from typing import List, Optional

from fastapi import APIRouter, Query

from app.core.data import get_incidents_df

router = APIRouter()

GRID = 0.0015  # ~150m, matches etl.py heatmap grid


@router.get("/points")
def points(
    years: Optional[List[int]] = Query(default=None),
    heads: Optional[List[str]] = Query(default=None),
    zones: Optional[List[str]] = Query(default=None),
    sexes: Optional[List[str]] = Query(default=None),
):
    """
    Returns grid-aggregated incident density points for the map layer, honoring
    the active filters. Points are snapped to a coarse grid rather than exact
    incident coordinates, both for performance and to avoid pinpointing any
    individual case location.
    """
    df = get_incidents_df()

    if years:
        df = df[df["Year"].isin(years)]
    if heads:
        df = df[df["Head"].isin(heads)]
    if zones:
        df = df[df["Zone_Name"].isin(zones)]
    if sexes:
        df = df[df["Victim_Sex"].isin(sexes)]

    if df.empty:
        return []

    gx = (df["Longitude"] / GRID).round().astype(int) * GRID
    gy = (df["Latitude"] / GRID).round().astype(int) * GRID
    grouped = df.groupby([gx.rename("gx"), gy.rename("gy")]).size().reset_index(name="weight")

    return [
        {"lng": round(r.gx, 5), "lat": round(r.gy, 5), "weight": int(r.weight)}
        for r in grouped.itertuples()
    ]


@router.get("/raw_points")
def raw_points(
    years: Optional[List[int]] = Query(default=None),
    heads: Optional[List[str]] = Query(default=None),
    zones: Optional[List[str]] = Query(default=None),
    sexes: Optional[List[str]] = Query(default=None),
):
    """
    Returns actual coordinates and details for individual crimes to be displayed
    on a point map. Note: This could return many points and should be filtered.
    """
    df = get_incidents_df()

    if years:
        df = df[df["Year"].isin(years)]
    if heads:
        df = df[df["Head"].isin(heads)]
    if zones:
        df = df[df["Zone_Name"].isin(zones)]
    if sexes:
        df = df[df["Victim_Sex"].isin(sexes)]

    if df.empty:
        return []

    # Limit to 50k points to prevent browser crash just in case
    if len(df) > 50000:
        df = df.sample(n=50000, random_state=42)

    return df[["Longitude", "Latitude", "Head", "Sub_Head", "Year", "Zone_Name", "PS_Name"]].rename(
        columns={"Longitude": "lng", "Latitude": "lat"}
    ).fillna("").to_dict(orient="records")
