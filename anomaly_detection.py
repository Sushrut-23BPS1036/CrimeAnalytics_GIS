"""
Anomaly Detection on Chennai Crime Records — Isolation Forest
================================================================

Flags individual crime records that look statistically unusual given
their spatial, temporal, and categorical context (e.g. a crime type
rarely seen at that location, an isolated incident far from any other
crime activity, or a record at an unusual time relative to its area's
normal pattern).

Pipeline:
    1. Load + clean crime records (pandas).
    2. Engineer per-record features:
         - Spatial: Latitude, Longitude, local crime density
           (neighbors within a radius, via haversine BallTree).
         - Temporal: Year, month, day-of-week (from Date_off/Year).
         - Categorical: frequency-encoded Head (crime type) and
           PS_Name (police station) — how common that category is
           overall, so rare categories stand out numerically.
    3. Train an Isolation Forest on the engineered feature matrix.
    4. Convert model output into a 0-100 anomaly_score (higher = more
       anomalous) and a Normal/Anomalous anomaly_type label.
    5. Export flagged + normal records as anomalies.geojson.

Usage:
    python anomaly_detection.py --input crime.csv --output anomalies.geojson \
        --contamination 0.05 --density-radius-km 0.5
"""

import argparse
import json
import sys

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import BallTree

CSV_ENCODING = "latin1"          # This crime CSV export is Latin-1, not UTF-8.
EARTH_RADIUS_KM = 6371.0088
RANDOM_STATE = 42

OUTPUT_PROPS = ["anomaly_score", "anomaly_type", "UID", "PS_Name", "District", "Head"]


# ---------------------------------------------------------------------------
# 1. Load & clean
# ---------------------------------------------------------------------------
def load_and_clean(csv_path: str) -> pd.DataFrame:
    """Load the crime CSV and drop rows with missing/invalid coordinates."""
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

    return df.reset_index(drop=True)


# ---------------------------------------------------------------------------
# 2. Feature engineering
# ---------------------------------------------------------------------------
def compute_local_density(df: pd.DataFrame, radius_km: float) -> np.ndarray:
    """
    For each crime record, count how many OTHER crime records fall
    within `radius_km` of it. This is a spatial-density feature: low
    density means an isolated/unusual location, high density means a
    known hotspot. Uses a haversine BallTree for O(n log n) neighbor
    queries so this scales past 30k+ records.
    """
    coords_rad = np.radians(df[["Latitude", "Longitude"]].to_numpy())
    tree = BallTree(coords_rad, metric="haversine")
    radius_rad = radius_km / EARTH_RADIUS_KM

    counts = tree.query_radius(coords_rad, r=radius_rad, count_only=True)
    # Subtract 1 to exclude the point itself from its own neighbor count.
    return counts - 1


def frequency_encode(series: pd.Series) -> pd.Series:
    """
    Encode a categorical column by how often each category occurs
    overall (as a fraction of all records). Rare categories get small
    values, common ones large — this gives Isolation Forest a numeric
    signal for "this crime type/station is unusual" without the
    dimensionality blowup of one-hot encoding on high-cardinality
    columns like PS_Name.
    """
    freq = series.value_counts(normalize=True)
    return series.map(freq).fillna(0)


def engineer_features(df: pd.DataFrame, density_radius_km: float) -> pd.DataFrame:
    """Build the numeric feature matrix used to train Isolation Forest."""
    features = pd.DataFrame(index=df.index)

    # --- Spatial features ---
    features["latitude"] = df["Latitude"]
    features["longitude"] = df["Longitude"]
    features["local_crime_density"] = compute_local_density(df, density_radius_km)

    # --- Temporal features ---
    features["year"] = df["Year"].fillna(df["Date_off_parsed"].dt.year).fillna(-1)
    features["month"] = df["Date_off_parsed"].dt.month.fillna(-1)
    features["day_of_week"] = df["Date_off_parsed"].dt.dayofweek.fillna(-1)

    # --- Categorical features (frequency-encoded) ---
    features["head_frequency"] = frequency_encode(df["Head"])
    features["ps_frequency"] = frequency_encode(df["PS_Name"])

    return features


# ---------------------------------------------------------------------------
# 3 & 4. Train Isolation Forest & derive scores/labels
# ---------------------------------------------------------------------------
def detect_anomalies(features: pd.DataFrame, contamination: float):
    """
    Train Isolation Forest and derive:
        - raw_score: sklearn's decision_function output (higher = more
          normal, lower/negative = more anomalous).
        - anomaly_score: raw_score rescaled to 0-100 where HIGHER means
          MORE anomalous (more intuitive for downstream consumers).
        - anomaly_type: 'Anomalous' for points the model flags as
          outliers (predict() == -1), else 'Normal'.
    """
    model = IsolationForest(
        n_estimators=300,
        contamination=contamination,
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )
    model.fit(features)

    raw_score = model.decision_function(features)   # higher = more normal
    predictions = model.predict(features)            # -1 = anomaly, 1 = normal

    # Flip sign so higher = more anomalous, then min-max scale to 0-100.
    inverted = -raw_score
    min_s, max_s = inverted.min(), inverted.max()
    if max_s > min_s:
        anomaly_score = (inverted - min_s) / (max_s - min_s) * 100
    else:
        anomaly_score = np.zeros_like(inverted)

    anomaly_type = np.where(predictions == -1, "Anomalous", "Normal")

    return anomaly_score.round(2), anomaly_type


# ---------------------------------------------------------------------------
# 5. Build GeoJSON
# ---------------------------------------------------------------------------
def build_geojson(df: pd.DataFrame, anomaly_score: np.ndarray, anomaly_type: np.ndarray) -> dict:
    """Build a GeoJSON FeatureCollection with anomaly results for every record."""
    df = df.copy()
    df["anomaly_score"] = anomaly_score
    df["anomaly_type"] = anomaly_type

    features = []
    for row in df.itertuples(index=False):
        row_dict = row._asdict()

        properties = {
            "anomaly_score": float(row_dict["anomaly_score"]),
            "anomaly_type": row_dict["anomaly_type"],
            "UID": row_dict.get("UID"),
            "PS_Name": row_dict.get("PS_Name"),
            "District": row_dict.get("District"),
            "Head": row_dict.get("Head"),
            "Latitude": float(row_dict["Latitude"]),
            "Longitude": float(row_dict["Longitude"]),
        }
        # Replace NaN scalars with None so the output is valid JSON.
        for key, value in properties.items():
            if isinstance(value, float) and np.isnan(value):
                properties[key] = None

        feature = {
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [row_dict["Longitude"], row_dict["Latitude"]],
            },
            "properties": properties,
        }
        features.append(feature)

    return {"type": "FeatureCollection", "features": features}


def main():
    parser = argparse.ArgumentParser(description="Isolation Forest crime anomaly detection")
    parser.add_argument("--input", required=True, help="Path to input crime CSV")
    parser.add_argument("--output", default="anomalies.geojson", help="Output GeoJSON path")
    parser.add_argument(
        "--contamination", type=float, default=0.05,
        help="Expected proportion of anomalous records (default: 0.05)",
    )
    parser.add_argument(
        "--density-radius-km", type=float, default=0.5,
        help="Radius (km) used to compute local crime density feature (default: 0.5 km)",
    )
    args = parser.parse_args()

    df = load_and_clean(args.input)
    if df.empty:
        print("No valid coordinate rows found after cleaning.", file=sys.stderr)
        sys.exit(1)
    print(f"Valid records: {len(df)}")

    features = engineer_features(df, args.density_radius_km)

    anomaly_score, anomaly_type = detect_anomalies(features, args.contamination)

    n_anomalous = int((anomaly_type == "Anomalous").sum())
    print(f"Anomalous records: {n_anomalous} ({n_anomalous / len(df):.1%})")
    print(f"Normal records: {len(df) - n_anomalous}")

    geojson = build_geojson(df, anomaly_score, anomaly_type)

    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(geojson, f, ensure_ascii=False)

    print(f"Wrote {args.output}")


if __name__ == "__main__":
    main()
