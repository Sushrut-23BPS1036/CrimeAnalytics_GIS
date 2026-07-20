"""
ETL script for the Chennai Crime Analytics Platform.

Reads the raw CSV + GeoJSON boundary files, strips personally identifiable
information, spatially joins each incident to its Ward/Zone polygon, and
writes out clean Parquet + GeoJSON artifacts that the FastAPI app serves.

Run once (or whenever the raw data changes):
    python etl.py
"""
import json
import re
from pathlib import Path

import geopandas as gpd
import pandas as pd
from shapely.geometry import Point

RAW_DIR = Path(__file__).parent / "app" / "data_raw"
OUT_DIR = Path(__file__).parent / "app" / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Columns that contain personally identifiable information (names, addresses,
# free-text narratives). These are NEVER loaded into the analytics platform.
PII_COLUMNS = [
    "Complaintant", "Victim", "Accused", "Accused_Ar", "GIST", "SOC", "Section",
]

KEEP_COLUMNS = [
    "UID", "PS_Name", "District", "Range", "Cr_No", "Year", "Head", "Sub_Head",
    "Known_Unknown", "Public_Pri", "Date_off", "Victim_Age", "Victim_Sex",
    "Stage", "Latitude", "Longitude",
]


def clean_sex(v: str) -> str:
    if not isinstance(v, str):
        return "Unknown"
    v = v.strip().lower()
    if v in ("male",):
        return "Male"
    if v in ("female",):
        return "Female"
    if v in ("transgender",):
        return "Transgender"
    return "Unknown"


def parse_date(v):
    if not isinstance(v, str) or not v.strip():
        return pd.NaT
    v = v.strip()
    for fmt in ("%d-%m-%Y %H:%M", "%d-%m-%Y", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
        try:
            return pd.to_datetime(v, format=fmt)
        except ValueError:
            continue
    return pd.to_datetime(v, errors="coerce", dayfirst=True)


def load_crimes() -> pd.DataFrame:
    df = pd.read_csv(RAW_DIR / "Overall_Crime_29112022.csv", encoding="latin1")
    df = df[[c for c in KEEP_COLUMNS if c in df.columns]].copy()

    df["Victim_Sex"] = df["Victim_Sex"].apply(clean_sex)
    df["Victim_Age"] = pd.to_numeric(df["Victim_Age"], errors="coerce")
    df.loc[(df["Victim_Age"] < 0) | (df["Victim_Age"] > 110), "Victim_Age"] = pd.NA

    df["Date_off"] = df["Date_off"].apply(parse_date)
    df["Year"] = pd.to_numeric(df["Year"], errors="coerce").astype("Int64")
    df.loc[df["Year"].isna() & df["Date_off"].notna(), "Year"] = df["Date_off"].dt.year
    df["Month"] = df["Date_off"].dt.month

    df["Latitude"] = pd.to_numeric(df["Latitude"], errors="coerce")
    df["Longitude"] = pd.to_numeric(df["Longitude"], errors="coerce")
    df = df.dropna(subset=["Latitude", "Longitude"])
    # Keep points inside a loose Chennai metro bounding box (drops bad geocodes)
    df = df[df["Latitude"].between(12.6, 13.3) & df["Longitude"].between(79.9, 80.5)]

    df["Head"] = df["Head"].fillna("Unknown").str.strip()
    df["Sub_Head"] = df["Sub_Head"].fillna("Unknown").str.strip()
    df["District"] = df["District"].fillna("Unknown").str.strip()
    df["PS_Name"] = df["PS_Name"].fillna("Unknown").str.strip()
    df["Known_Unknown"] = df["Known_Unknown"].fillna("Unknown").str.strip()
    df["Public_Pri"] = df["Public_Pri"].fillna("Unknown").str.strip()
    df["Stage"] = df["Stage"].fillna("Unknown").str.strip()

    return df.reset_index(drop=True)


def spatial_join_wards(df: pd.DataFrame) -> gpd.GeoDataFrame:
    wards = gpd.read_file(RAW_DIR / "Wards.geojson")
    zones = gpd.read_file(RAW_DIR / "Zones.geojson")

    geometry = [Point(xy) for xy in zip(df["Longitude"], df["Latitude"])]
    gdf = gpd.GeoDataFrame(df, geometry=geometry, crs="EPSG:4326")

    if wards.crs is None:
        wards.set_crs("EPSG:4326", inplace=True)
    else:
        wards = wards.to_crs("EPSG:4326")

    joined = gpd.sjoin(gdf, wards[["Ward_No", "Zone_No", "Zone_Name", "geometry"]],
                        how="left", predicate="within")
    joined = joined.drop(columns=["index_right"], errors="ignore")
    joined = joined.rename(columns={"Zone_No": "Ward_Zone_No"})
    joined["Ward_No"] = joined["Ward_No"].fillna(-1).astype(int)
    joined["Zone_Name"] = joined["Zone_Name"].fillna("Unmapped")
    return joined


def write_geojson_copies():
    for name in ("CMA.geojson", "Wards.geojson", "Zones.geojson"):
        gdf = gpd.read_file(RAW_DIR / name)
        if gdf.crs is None:
            gdf.set_crs("EPSG:4326", inplace=True)
        else:
            gdf = gdf.to_crs("EPSG:4326")
        # simplify slightly for faster map rendering
        gdf["geometry"] = gdf.geometry.simplify(0.0002, preserve_topology=True)
        (OUT_DIR / name).write_text(gdf.to_json())


def build_aggregates(gdf: gpd.GeoDataFrame):
    df = pd.DataFrame(gdf.drop(columns="geometry"))

    kpis = {
        "total_crimes": int(len(df)),
        "years_covered": [int(y) for y in sorted(df["Year"].dropna().unique())],
        "total_wards": int(df["Ward_No"][df["Ward_No"] > 0].nunique()),
        "total_zones": int(df["Zone_Name"].nunique()),
        "total_police_stations": int(df["PS_Name"].nunique()),
        "crime_heads": int(df["Head"].nunique()),
        "unmapped_points": int((df["Ward_No"] == -1).sum()),
    }

    trend = (df.dropna(subset=["Year"])
               .groupby(["Year", "Head"]).size()
               .reset_index(name="count"))
    trend["Year"] = trend["Year"].astype(int)

    crime_types = (df.groupby(["Head", "Sub_Head"]).size()
                     .reset_index(name="count")
                     .sort_values("count", ascending=False))

    ward_stats = (df[df["Ward_No"] > 0]
                  .groupby(["Ward_No", "Zone_Name"]).size()
                  .reset_index(name="count")
                  .sort_values("count", ascending=False))

    zone_stats = (df.groupby("Zone_Name").size()
                    .reset_index(name="count")
                    .sort_values("count", ascending=False))

    ps_stats = (df.groupby(["PS_Name", "District"]).size()
                  .reset_index(name="count")
                  .sort_values("count", ascending=False))

    victim_age_bins = pd.cut(
        df["Victim_Age"], bins=[0, 12, 18, 25, 35, 45, 60, 120],
        labels=["0-12", "13-18", "19-25", "26-35", "36-45", "46-60", "60+"],
    )
    victim_age = (victim_age_bins.value_counts()
                  .reindex(["0-12", "13-18", "19-25", "26-35", "36-45", "46-60", "60+"])
                  .fillna(0).astype(int))
    victim_sex = df["Victim_Sex"].value_counts()

    victim_analytics = {
        "by_age_band": [{"band": k, "count": int(v)} for k, v in victim_age.items()],
        "by_sex": [{"sex": k, "count": int(v)} for k, v in victim_sex.items()],
        "known_vs_unknown": [
            {"label": k, "count": int(v)}
            for k, v in df["Known_Unknown"].value_counts().items()
        ],
        "public_vs_private": [
            {"label": k, "count": int(v)}
            for k, v in df["Public_Pri"].value_counts().items()
        ],
    }

    # Heatmap: aggregate points to a coarse grid (privacy + payload size)
    grid = 0.0015
    df["gx"] = (df["Longitude"] / grid).round().astype(int) * grid
    df["gy"] = (df["Latitude"] / grid).round().astype(int) * grid
    heat = (df.groupby(["gx", "gy"]).size().reset_index(name="weight"))
    heatmap_points = [
        {"lng": round(r.gx, 5), "lat": round(r.gy, 5), "weight": int(r.weight)}
        for r in heat.itertuples()
    ]

    monthly = (df.dropna(subset=["Year", "Month"])
                 .groupby(["Year", "Month"]).size()
                 .reset_index(name="count"))
    monthly["Year"] = monthly["Year"].astype(int)
    monthly["Month"] = monthly["Month"].astype(int)

    stage_stats = df["Stage"].value_counts()

    outputs = {
        "kpis.json": kpis,
        "crime_trends.json": trend.to_dict(orient="records"),
        "monthly_trends.json": monthly.to_dict(orient="records"),
        "crime_types.json": crime_types.to_dict(orient="records"),
        "ward_stats.json": ward_stats.to_dict(orient="records"),
        "zone_stats.json": zone_stats.to_dict(orient="records"),
        "police_station_stats.json": ps_stats.to_dict(orient="records"),
        "victim_analytics.json": victim_analytics,
        "heatmap_points.json": heatmap_points,
        "stage_stats.json": [{"stage": k, "count": int(v)} for k, v in stage_stats.items()],
    }
    for fname, payload in outputs.items():
        (OUT_DIR / fname).write_text(json.dumps(payload))

    # Also persist the cleaned, joined, non-PII incident table for the API's
    # dynamic filtering endpoints.
    df.drop(columns=["gx", "gy"], errors="ignore").to_parquet(OUT_DIR / "incidents.parquet", index=False)


def main():
    print("Loading & cleaning CSV ...")
    df = load_crimes()
    print(f"  {len(df)} geocoded, non-PII incident rows")

    print("Spatial-joining to Wards/Zones ...")
    gdf = spatial_join_wards(df)

    print("Writing simplified boundary GeoJSON ...")
    write_geojson_copies()

    print("Building aggregates ...")
    build_aggregates(gdf)

    print(f"Done. Artifacts written to {OUT_DIR}")


if __name__ == "__main__":
    main()
