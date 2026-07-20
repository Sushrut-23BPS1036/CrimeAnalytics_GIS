import numpy as np
from typing import List, Optional
from fastapi import APIRouter, Query
from app.core.data import get_incidents_df

router = APIRouter()

@router.get("/dbscan")
def dbscan_predictions(
    years: Optional[List[int]] = Query(default=None),
    heads: Optional[List[str]] = Query(default=None),
    zones: Optional[List[str]] = Query(default=None),
    sexes: Optional[List[str]] = Query(default=None),
    eps_km: float = Query(default=0.5, description="Epsilon distance in km for DBSCAN"),
    min_samples: int = Query(default=10, description="Minimum samples for a cluster"),
):
    """
    Runs DBSCAN clustering on the filtered incidents and returns hotpots as GeoJSON polygons.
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

    # We need lat and lng
    df = df.dropna(subset=["Latitude", "Longitude"])
    
    if df.empty or len(df) < min_samples:
        return {"type": "FeatureCollection", "features": []}

    coords = df[["Latitude", "Longitude"]].astype(float).values

    # eps in radians for haversine (Earth radius ~ 6371 km)
    eps_rad = eps_km / 6371.0

    from sklearn.cluster import DBSCAN
    db = DBSCAN(eps=eps_rad, min_samples=min_samples, metric="haversine", algorithm="ball_tree")
    labels = db.fit_predict(np.radians(coords))
    
    df["cluster"] = labels

    clusters = []
    
    from shapely.geometry import MultiPoint, mapping
    
    unique_labels = set(labels)
    for cluster_id in unique_labels:
        if cluster_id == -1:
            continue
            
        cluster_points = df[df["cluster"] == cluster_id]
        if len(cluster_points) < 3:
            continue # Need at least 3 points for a polygon

        # Calculate dominant crime type
        if "Head" in cluster_points.columns and not cluster_points["Head"].empty:
            dominant_type = cluster_points["Head"].mode().iloc[0]
        else:
            dominant_type = "Unknown"

        # Calculate polygon using convex hull
        pts = cluster_points[["Longitude", "Latitude"]].astype(float).values.tolist()
        mp = MultiPoint(pts)
        hull = mp.convex_hull
        
        # We need a polygon. If all points are collinear, convex_hull might be a LineString.
        if hull.geom_type != 'Polygon':
            continue

        geom = mapping(hull)

        clusters.append({
            "type": "Feature",
            "geometry": geom,
            "properties": {
                "cluster_id": int(cluster_id),
                "crime_count": len(cluster_points),
                "dominant_crime_type": dominant_type,
                "density": round(len(cluster_points) / (hull.area * 111 * 111 + 0.0001), 2)
            }
        })
        
    return {
        "type": "FeatureCollection",
        "features": clusters
    }
