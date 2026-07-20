from typing import List, Optional

from fastapi import APIRouter, Query

from app.core.data import (
    get_crime_trends,
    get_crime_types,
    get_incidents_df,
    get_kpis,
    get_monthly_trends,
    get_police_station_stats,
    get_stage_stats,
    get_victim_analytics,
    get_ward_stats,
    get_zone_stats,
)

router = APIRouter()


@router.get("/kpis")
def kpis():
    return get_kpis()


@router.get("/crime-trends")
def crime_trends():
    return get_crime_trends()


@router.get("/monthly-trends")
def monthly_trends():
    return get_monthly_trends()


@router.get("/crime-types")
def crime_types():
    return get_crime_types()


@router.get("/wards")
def ward_stats():
    return get_ward_stats()


@router.get("/zones")
def zone_stats():
    return get_zone_stats()


@router.get("/police-stations")
def police_station_stats():
    return get_police_station_stats()


@router.get("/victims")
def victim_analytics():
    return get_victim_analytics()


@router.get("/stages")
def stage_stats():
    return get_stage_stats()


@router.get("/filter-options")
def filter_options():
    df = get_incidents_df()
    return {
        "years": sorted(int(y) for y in df["Year"].dropna().unique()),
        "heads": sorted(df["Head"].dropna().unique().tolist()),
        "zones": sorted(df["Zone_Name"].dropna().unique().tolist()),
        "sexes": sorted(df["Victim_Sex"].dropna().unique().tolist()),
        "known_unknown": sorted(df["Known_Unknown"].dropna().unique().tolist()),
        "public_private": sorted(df["Public_Pri"].dropna().unique().tolist()),
    }


@router.get("/summary")
def filtered_summary(
    years: Optional[List[int]] = Query(default=None),
    heads: Optional[List[str]] = Query(default=None),
    zones: Optional[List[str]] = Query(default=None),
    sexes: Optional[List[str]] = Query(default=None),
):
    """
    Dynamically recomputed dashboard summary for whatever filter combination
    the sidebar currently has selected. Powers the KPI cards, charts, and map
    choropleth so they all update together.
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

    kpis = {
        "total_crimes": int(len(df)),
        "total_wards": int(df.loc[df["Ward_No"] > 0, "Ward_No"].nunique()),
        "total_zones": int(df["Zone_Name"].nunique()),
        "total_police_stations": int(df["PS_Name"].nunique()),
    }

    trend = (
        df.dropna(subset=["Year"])
        .groupby(["Year", "Head"]).size()
        .reset_index(name="count")
    )
    trend["Year"] = trend["Year"].astype(int)

    crime_types = (
        df.groupby(["Head", "Sub_Head"]).size()
        .reset_index(name="count")
        .sort_values("count", ascending=False)
        .head(20)
    )

    ward_stats = (
        df[df["Ward_No"] > 0]
        .groupby(["Ward_No", "Zone_Name"]).size()
        .reset_index(name="count")
        .sort_values("count", ascending=False)
    )

    zone_stats = (
        df.groupby("Zone_Name").size()
        .reset_index(name="count")
        .sort_values("count", ascending=False)
    )

    ps_stats = (
        df.groupby(["PS_Name", "District"]).size()
        .reset_index(name="count")
        .sort_values("count", ascending=False)
        .head(30)
    )

    victim_sex = df["Victim_Sex"].value_counts()

    return {
        "kpis": kpis,
        "crime_trends": trend.to_dict(orient="records"),
        "crime_types": crime_types.to_dict(orient="records"),
        "ward_stats": ward_stats.to_dict(orient="records"),
        "zone_stats": zone_stats.to_dict(orient="records"),
        "police_station_stats": ps_stats.to_dict(orient="records"),
        "victim_by_sex": [{"sex": k, "count": int(v)} for k, v in victim_sex.items()],
    }
