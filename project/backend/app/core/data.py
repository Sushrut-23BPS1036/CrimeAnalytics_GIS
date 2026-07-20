"""
Loads the pre-computed (ETL'd) artifacts once at process start and keeps them
in memory. All artifacts are non-PII: individual names/addresses were
stripped in etl.py before this data ever touches the API layer.
"""
import json
from functools import lru_cache
from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def _read_json(name: str):
    path = DATA_DIR / name
    if not path.exists():
        raise FileNotFoundError(
            f"{path} not found. Did you run `python etl.py` in /backend first?"
        )
    return json.loads(path.read_text())


@lru_cache
def get_kpis():
    return _read_json("kpis.json")


@lru_cache
def get_crime_trends():
    return _read_json("crime_trends.json")


@lru_cache
def get_monthly_trends():
    return _read_json("monthly_trends.json")


@lru_cache
def get_crime_types():
    return _read_json("crime_types.json")


@lru_cache
def get_ward_stats():
    return _read_json("ward_stats.json")


@lru_cache
def get_zone_stats():
    return _read_json("zone_stats.json")


@lru_cache
def get_police_station_stats():
    return _read_json("police_station_stats.json")


@lru_cache
def get_victim_analytics():
    return _read_json("victim_analytics.json")


@lru_cache
def get_heatmap_points():
    return _read_json("heatmap_points.json")


@lru_cache
def get_stage_stats():
    return _read_json("stage_stats.json")


@lru_cache
def get_geojson(layer: str):
    mapping = {"cma": "CMA.geojson", "wards": "Wards.geojson", "zones": "Zones.geojson"}
    if layer not in mapping:
        raise ValueError(f"Unknown layer '{layer}'")
    return _read_json(mapping[layer])


@lru_cache
def get_incidents_df() -> pd.DataFrame:
    path = DATA_DIR / "incidents.parquet"
    if not path.exists():
        raise FileNotFoundError(
            f"{path} not found. Did you run `python etl.py` in /backend first?"
        )
    return pd.read_parquet(path)
