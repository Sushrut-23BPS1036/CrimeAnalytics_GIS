import argparse
import sys

import geopandas as gpd
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder

CSV_ENCODING = "latin1"
WARD_ID_COL = "Ward_No"
WARD_CRS = "EPSG:4326"
RANDOM_STATE = 42

def load_crime_data(csv_path: str) -> pd.DataFrame:
    df = pd.read_csv(csv_path, encoding=CSV_ENCODING, low_memory=False)

    df["Latitude"] = pd.to_numeric(df["Latitude"], errors="coerce")
    df["Longitude"] = pd.to_numeric(df["Longitude"], errors="coerce")
    df = df.dropna(subset=["Latitude", "Longitude"])

    valid_lat = df["Latitude"].between(-90, 90)
    valid_lon = df["Longitude"].between(-180, 180)
    not_origin = ~((df["Latitude"] == 0) & (df["Longitude"] == 0))
    df = df[valid_lat & valid_lon & not_origin]

    df["Date_off_parsed"] = pd.to_datetime(df["Date_off"], errors="coerce")
    df["Year"] = pd.to_numeric(df["Year"], errors="coerce")
    df["Month"] = df["Date_off_parsed"].dt.month

    # Filter out missing Head
    df = df.dropna(subset=["Head"])

    return df.reset_index(drop=True)

def spatial_join_to_wards(crime_df: pd.DataFrame, wards_gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    crime_points = gpd.GeoDataFrame(
        crime_df,
        geometry=gpd.points_from_xy(crime_df["Longitude"], crime_df["Latitude"]),
        crs=WARD_CRS,
    )

    wards_gdf = wards_gdf.to_crs(WARD_CRS)

    joined = gpd.sjoin(
        crime_points, wards_gdf[[WARD_ID_COL, "geometry"]],
        how="inner", predicate="within",
    )
    return joined

def engineer_features(joined: gpd.GeoDataFrame, wards_gdf: gpd.GeoDataFrame) -> pd.DataFrame:
    all_ward_ids = wards_gdf[WARD_ID_COL].unique()
    all_heads = joined["Head"].unique()

    # Create a full cross product of wards and crime types
    index = pd.MultiIndex.from_product([all_ward_ids, all_heads], names=[WARD_ID_COL, "crime_type"])
    base_df = pd.DataFrame(index=index).reset_index()

    # 1. Ward overall diversity
    ward_diversity = joined.groupby(WARD_ID_COL)["Head"].nunique().rename("ward_diversity").reset_index()
    base_df = base_df.merge(ward_diversity, on=WARD_ID_COL, how="left").fillna(0)

    # 2. Historical count per (ward, crime_type)
    hist_count = joined.groupby([WARD_ID_COL, "Head"]).size().rename("historical_count").reset_index()
    hist_count.rename(columns={"Head": "crime_type"}, inplace=True)
    base_df = base_df.merge(hist_count, on=[WARD_ID_COL, "crime_type"], how="left").fillna({"historical_count": 0})

    # 3. Recent activity (last 2 years approx, say Year >= 2021)
    recent_joined = joined[joined["Year"] >= 2021]
    recent_count = recent_joined.groupby([WARD_ID_COL, "Head"]).size().rename("recent_activity").reset_index()
    recent_count.rename(columns={"Head": "crime_type"}, inplace=True)
    base_df = base_df.merge(recent_count, on=[WARD_ID_COL, "crime_type"], how="left").fillna({"recent_activity": 0})

    # 4. Unique PS count per (ward, crime_type)
    ps_count = joined.groupby([WARD_ID_COL, "Head"])["PS_Name"].nunique().rename("unique_ps_count").reset_index()
    ps_count.rename(columns={"Head": "crime_type"}, inplace=True)
    base_df = base_df.merge(ps_count, on=[WARD_ID_COL, "crime_type"], how="left").fillna({"unique_ps_count": 0})

    # 5. Dominant month
    def get_mode(s):
        m = s.mode()
        return m.iloc[0] if not m.empty else -1

    dom_month = joined.groupby([WARD_ID_COL, "Head"])["Month"].agg(get_mode).rename("dominant_month").reset_index()
    dom_month.rename(columns={"Head": "crime_type"}, inplace=True)
    base_df = base_df.merge(dom_month, on=[WARD_ID_COL, "crime_type"], how="left").fillna({"dominant_month": -1})

    # 6. Crime Trend (Recent Activity / Average Historical Activity)
    # Average Historical Activity = Historical Count / (Max Year - Min Year + 1)
    year_span = joined.groupby([WARD_ID_COL, "Head"])["Year"].agg(
        lambda s: (s.max() - s.min() + 1) if s.notna().any() else 1
    ).rename("active_year_span").reset_index()
    year_span.rename(columns={"Head": "crime_type"}, inplace=True)
    base_df = base_df.merge(year_span, on=[WARD_ID_COL, "crime_type"], how="left").fillna({"active_year_span": 1})
    
    base_df["avg_yearly_activity"] = base_df["historical_count"] / base_df["active_year_span"]
    base_df["crime_trend"] = base_df["recent_activity"] - base_df["avg_yearly_activity"]

    return base_df

def label_risk_tertiles(features: pd.DataFrame) -> pd.DataFrame:
    # Calculate tertiles WITHIN each crime_type
    def assign_tertile(group):
        if group["historical_count"].max() == 0:
            group["risk_label"] = "Low Risk"
            return group
        
        ranks = group["historical_count"].rank(method="first")
        try:
            tertile = pd.qcut(ranks, q=3, labels=["Low Risk", "Medium Risk", "High Risk"])
            group["risk_label"] = tertile.astype(str)
        except ValueError:
            group["risk_label"] = "Low Risk"
        return group

    return features.groupby("crime_type", group_keys=False).apply(assign_tertile)

def train_risk_classifier(features: pd.DataFrame):
    # One-hot encode the crime_type to use as a feature
    features_encoded = pd.get_dummies(features, columns=["crime_type"])
    
    feature_cols = [
        c for c in features_encoded.columns
        if c not in (WARD_ID_COL, "risk_label", "active_year_span", "avg_yearly_activity")
    ]
    
    X = features_encoded[feature_cols]
    y = features_encoded["risk_label"]

    label_encoder = LabelEncoder()
    # Ensure standard ordering mapping if possible
    # We want High Risk to be properly encoded so we can find it in classes_
    y_encoded = label_encoder.fit_transform(y)

    clf = RandomForestClassifier(
        n_estimators=300, max_depth=3, min_samples_leaf=5, max_features='sqrt', random_state=RANDOM_STATE, n_jobs=-1
    )
    clf.fit(X, y_encoded)

    return clf, label_encoder, feature_cols, features_encoded

def score_wards(features: pd.DataFrame, features_encoded: pd.DataFrame, clf, label_encoder, feature_cols) -> pd.DataFrame:
    X = features_encoded[feature_cols]

    pred_encoded = clf.predict(X)
    pred_proba = clf.predict_proba(X)

    features = features.copy()
    features["risk_category"] = label_encoder.inverse_transform(pred_encoded)
    
    # Confidence is max probability
    features["prediction_confidence"] = pred_proba.max(axis=1).round(4)

    # Risk Score: Probability of "High Risk" class * 100
    try:
        high_risk_idx = list(label_encoder.classes_).index("High Risk")
        features["risk_score"] = (pred_proba[:, high_risk_idx] * 100).round(2)
    except ValueError:
        # If "High Risk" is not in classes (e.g. no high risk labels), risk score is 0
        features["risk_score"] = 0.0

    return features

def build_output_geojson(wards_gdf: gpd.GeoDataFrame, scored: pd.DataFrame) -> gpd.GeoDataFrame:
    # Merge prediction results onto the original ward geometries.
    # Wards GDF has ~200 rows. Scored has ~200 * 4 = 800 rows.
    # Merging will result in ~800 rows with duplicated geometries, which is exactly what we want for GeoJSON layer filtering.
    
    merged = wards_gdf.merge(scored, on=WARD_ID_COL, how="inner")
    
    merged["ward_name"] = "Ward " + merged[WARD_ID_COL].astype(int).astype(str) + " (" + merged["Zone_Name"] + ")"

    output_cols = [
        "ward_name", WARD_ID_COL, "crime_type", "historical_count", "risk_score",
        "risk_category", "prediction_confidence", "geometry",
    ]
    return merged[output_cols]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--crime-csv", required=True)
    parser.add_argument("--wards-geojson", required=True)
    parser.add_argument("--output", default="ward_risk.geojson")
    args = parser.parse_args()

    print("Loading crime data...")
    crime_df = load_crime_data(args.crime_csv)
    print("Loading ward boundaries...")
    wards_gdf = gpd.read_file(args.wards_geojson)

    print("Spatial join: assigning crimes to wards...")
    joined = spatial_join_to_wards(crime_df, wards_gdf)

    print("Engineering ward-level features per crime type...")
    features = engineer_features(joined, wards_gdf)

    print("Labeling wards by historical crime tertiles per crime type...")
    features = label_risk_tertiles(features)

    print("Training Random Forest classifier...")
    clf, label_encoder, feature_cols, features_encoded = train_risk_classifier(features)

    print("Scoring wards...")
    scored = score_wards(features, features_encoded, clf, label_encoder, feature_cols)

    print("Merging results into ward geometries...")
    output_gdf = build_output_geojson(wards_gdf, scored)

    print(f"Writing {args.output}...")
    # Convert to standard GeoJSON format compatible with front-end
    output_gdf.to_file(args.output, driver="GeoJSON")

    print(f"\nDone. Wrote {len(output_gdf)} ward-crime features to {args.output}")

if __name__ == "__main__":
    main()
