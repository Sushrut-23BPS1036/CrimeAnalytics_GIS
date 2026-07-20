"""
Ward-Level Crime Risk Prediction — Chennai Metropolitan Area
==============================================================

Pipeline:
    1. Load + clean crime records (pandas).
    2. Load ward boundaries (GeoPandas).
    3. Spatial join: assign every crime point to its containing ward.
    4. Aggregate per-ward features (volume, category mix, PS diversity,
       temporal spread).
    5. Label each ward Low/Medium/High risk from its historical crime
       density (via quantile tertiles), then train a Random Forest to
       learn that mapping from the engineered features.
    6. Score every ward with the trained model, derive a 0-100
       normalized risk_score and a prediction_confidence, and merge
       the results back onto the ward geometries.
    7. Export ward_risk.geojson.

Usage:
    python ward_risk_model.py \
        --crime-csv path/to/crime.csv \
        --wards-geojson path/to/wards.geojson \
        --output ward_risk.geojson
"""

import argparse
import sys

import geopandas as gpd
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder

CSV_ENCODING = "latin1"          # This crime CSV export is Latin-1, not UTF-8.
WARD_ID_COL = "Ward_No"          # Unique ward identifier in wards.geojson.
WARD_CRS = "EPSG:4326"           # Wards ship in plain lat/lon (WGS84).
RANDOM_STATE = 42


# ---------------------------------------------------------------------------
# 1. Load & clean crime data
# ---------------------------------------------------------------------------
def load_crime_data(csv_path: str) -> pd.DataFrame:
    """Load the crime CSV and drop rows with missing/invalid coordinates."""
    df = pd.read_csv(csv_path, encoding=CSV_ENCODING, low_memory=False)

    df["Latitude"] = pd.to_numeric(df["Latitude"], errors="coerce")
    df["Longitude"] = pd.to_numeric(df["Longitude"], errors="coerce")
    df = df.dropna(subset=["Latitude", "Longitude"])

    valid_lat = df["Latitude"].between(-90, 90)
    valid_lon = df["Longitude"].between(-180, 180)
    not_origin = ~((df["Latitude"] == 0) & (df["Longitude"] == 0))
    df = df[valid_lat & valid_lon & not_origin]

    # Parse Date_off (day-first-ish, mixed formats in this dataset) for
    # temporal features; keep Year as a numeric fallback.
    df["Date_off_parsed"] = pd.to_datetime(df["Date_off"], errors="coerce")
    df["Year"] = pd.to_numeric(df["Year"], errors="coerce")

    return df.reset_index(drop=True)


# ---------------------------------------------------------------------------
# 2 & 3. Spatial join crimes -> wards
# ---------------------------------------------------------------------------
def spatial_join_to_wards(crime_df: pd.DataFrame, wards_gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """Assign each crime record to the ward polygon that contains it."""
    crime_points = gpd.GeoDataFrame(
        crime_df,
        geometry=gpd.points_from_xy(crime_df["Longitude"], crime_df["Latitude"]),
        crs=WARD_CRS,
    )

    # Ensure wards are in the same CRS as the crime points before joining.
    wards_gdf = wards_gdf.to_crs(WARD_CRS)

    # 'within' predicate: a crime point belongs to the ward polygon it
    # falls inside. sjoin uses a spatial index internally, so this stays
    # efficient well past 30k points against ~200 ward polygons.
    joined = gpd.sjoin(
        crime_points, wards_gdf[[WARD_ID_COL, "geometry"]],
        how="inner", predicate="within",
    )
    return joined


# ---------------------------------------------------------------------------
# 4. Feature engineering per ward
# ---------------------------------------------------------------------------
def engineer_ward_features(joined: gpd.GeoDataFrame, wards_gdf: gpd.GeoDataFrame) -> pd.DataFrame:
    """
    Aggregate crime records (already tagged with their ward) into one
    feature row per ward. Wards with zero recorded crimes are included
    with all-zero features so every ward gets scored, not just ones
    with historical data.
    """
    all_ward_ids = wards_gdf[WARD_ID_COL]

    # --- Total crime count per ward ---
    crime_count = joined.groupby(WARD_ID_COL).size().rename("crime_count")

    # --- Crime category (Head) distribution, as proportions per ward ---
    head_counts = pd.crosstab(joined[WARD_ID_COL], joined["Head"])
    head_props = head_counts.div(head_counts.sum(axis=1), axis=0).add_prefix("head_pct_")

    # A simple diversity measure: how many distinct crime categories
    # occur in the ward (a ward dominated by one category behaves
    # differently from one with many).
    head_diversity = (head_counts > 0).sum(axis=1).rename("head_category_diversity")

    # --- Number of unique police stations covering the ward ---
    ps_diversity = joined.groupby(WARD_ID_COL)["PS_Name"].nunique().rename("unique_ps_count")

    # --- Temporal features ---
    # Span of years the ward has recorded crime activity over, and the
    # average crimes/year (crime rate normalized by data time span) —
    # both help distinguish a ward with a short intense spike from one
    # with sustained activity.
    year_span = joined.groupby(WARD_ID_COL)["Year"].agg(
        lambda s: (s.max() - s.min() + 1) if s.notna().any() else np.nan
    ).rename("active_year_span")

    # Most crime-active month across the ward's history (seasonality
    # signal), falls back to -1 if no parseable dates.
    month = joined["Date_off_parsed"].dt.month
    dominant_month = (
        month.groupby(joined[WARD_ID_COL])
        .agg(lambda s: s.mode().iloc[0] if not s.mode().empty else -1)
        .rename("dominant_crime_month")
    )

    # --- Assemble the feature table, reindexed to ALL wards ---
    features = pd.concat(
        [crime_count, head_props, head_diversity, ps_diversity, year_span, dominant_month],
        axis=1,
    ).reindex(all_ward_ids).fillna(0)

    features["crime_rate_per_year"] = features["crime_count"] / features["active_year_span"].replace(0, np.nan)
    features["crime_rate_per_year"] = features["crime_rate_per_year"].fillna(0)

    features.index.name = WARD_ID_COL
    return features.reset_index()


# ---------------------------------------------------------------------------
# 5. Label wards & train Random Forest
# ---------------------------------------------------------------------------
def label_risk_tertiles(crime_count: pd.Series) -> pd.Series:
    """
    Derive an initial Low/Medium/High risk label per ward from its
    historical crime_count using tertiles (roughly equal-sized risk
    groups). This becomes the training target for the Random Forest —
    the model then learns the *feature pattern* behind these labels so
    it can also express relative confidence, not just replay the count.
    """
    ranks = crime_count.rank(method="first")
    tertile = pd.qcut(ranks, q=3, labels=["Low Risk", "Medium Risk", "High Risk"])
    return tertile.astype(str)


def train_risk_classifier(features: pd.DataFrame):
    """Train a Random Forest to classify wards into risk categories."""
    feature_cols = [
        c for c in features.columns
        if c not in (WARD_ID_COL, "risk_label")
    ]
    X = features[feature_cols]
    y = features["risk_label"]

    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y)

    # Small dataset (~200 wards) -> keep a modest holdout just to report
    # a sanity-check accuracy; the final model is refit on all wards so
    # every ward benefits from the full training signal when scored.
    if len(features) >= 10:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y_encoded, test_size=0.2, random_state=RANDOM_STATE, stratify=y_encoded
        )
        clf_check = RandomForestClassifier(
            n_estimators=300, max_depth=None, random_state=RANDOM_STATE, n_jobs=-1
        )
        clf_check.fit(X_train, y_train)
        holdout_acc = clf_check.score(X_test, y_test)
    else:
        holdout_acc = None

    clf = RandomForestClassifier(
        n_estimators=300, max_depth=None, random_state=RANDOM_STATE, n_jobs=-1
    )
    clf.fit(X, y_encoded)

    return clf, label_encoder, feature_cols, holdout_acc


# ---------------------------------------------------------------------------
# 6. Score wards: risk_score, risk_category, prediction_confidence
# ---------------------------------------------------------------------------
def score_wards(features: pd.DataFrame, clf, label_encoder, feature_cols) -> pd.DataFrame:
    """Predict risk category + confidence, and compute a 0-100 risk score."""
    X = features[feature_cols]

    pred_encoded = clf.predict(X)
    pred_proba = clf.predict_proba(X)

    features = features.copy()
    features["risk_category"] = label_encoder.inverse_transform(pred_encoded)
    # Confidence = probability the model assigned to its predicted class.
    features["prediction_confidence"] = pred_proba.max(axis=1).round(4)

    # Normalized 0-100 risk score from crime_count, so the score is a
    # continuous complement to the discrete category (two "High Risk"
    # wards can still be differentiated by score).
    min_c, max_c = features["crime_count"].min(), features["crime_count"].max()
    if max_c > min_c:
        features["risk_score"] = (
            (features["crime_count"] - min_c) / (max_c - min_c) * 100
        ).round(2)
    else:
        features["risk_score"] = 0.0

    return features


# ---------------------------------------------------------------------------
# 7. Merge back onto ward geometries & export
# ---------------------------------------------------------------------------
def build_output_geojson(wards_gdf: gpd.GeoDataFrame, scored: pd.DataFrame) -> gpd.GeoDataFrame:
    """Merge prediction results onto the original ward geometries."""
    merged = wards_gdf.merge(scored, on=WARD_ID_COL, how="left")

    # Build a human-readable ward name since the source data has no
    # explicit name field, only Ward_No + Zone_Name.
    merged["ward_name"] = "Ward " + merged[WARD_ID_COL].astype(int).astype(str) + " (" + merged["Zone_Name"] + ")"

    output_cols = [
        "ward_name", WARD_ID_COL, "crime_count", "risk_score",
        "risk_category", "prediction_confidence", "geometry",
    ]
    return merged[output_cols]


def main():
    parser = argparse.ArgumentParser(description="Ward-level crime risk prediction")
    parser.add_argument("--crime-csv", required=True)
    parser.add_argument("--wards-geojson", required=True)
    parser.add_argument("--output", default="ward_risk.geojson")
    args = parser.parse_args()

    print("Loading crime data...")
    crime_df = load_crime_data(args.crime_csv)
    print(f"  {len(crime_df)} valid crime records")

    print("Loading ward boundaries...")
    wards_gdf = gpd.read_file(args.wards_geojson)
    print(f"  {len(wards_gdf)} wards")

    if WARD_ID_COL not in wards_gdf.columns:
        print(f"Expected ward id column '{WARD_ID_COL}' not found in wards file.", file=sys.stderr)
        sys.exit(1)

    print("Spatial join: assigning crimes to wards...")
    joined = spatial_join_to_wards(crime_df, wards_gdf)
    print(f"  {len(joined)} records matched to a ward ({len(crime_df) - len(joined)} fell outside all ward polygons)")

    print("Engineering ward-level features...")
    features = engineer_ward_features(joined, wards_gdf)

    print("Labeling wards by historical crime tertiles...")
    features["risk_label"] = label_risk_tertiles(features["crime_count"])

    print("Training Random Forest classifier...")
    clf, label_encoder, feature_cols, holdout_acc = train_risk_classifier(features)
    if holdout_acc is not None:
        print(f"  Holdout accuracy: {holdout_acc:.3f}")

    print("Scoring wards...")
    scored = score_wards(features, clf, label_encoder, feature_cols)

    print("Merging results into ward geometries...")
    output_gdf = build_output_geojson(wards_gdf, scored)

    print(f"Writing {args.output}...")
    output_gdf.to_file(args.output, driver="GeoJSON")

    print("\nRisk category distribution:")
    print(output_gdf["risk_category"].value_counts())
    print(f"\nDone. Wrote {len(output_gdf)} ward features to {args.output}")


if __name__ == "__main__":
    main()
