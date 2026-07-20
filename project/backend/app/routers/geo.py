from fastapi import APIRouter, HTTPException

from app.core.data import get_geojson, get_heatmap_points

router = APIRouter()


@router.get("/boundaries/{layer}")
def boundaries(layer: str):
    """layer: cma | wards | zones"""
    try:
        return get_geojson(layer)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/heatmap")
def heatmap():
    """Grid-aggregated point weights (privacy-safe, no individual incidents)."""
    return get_heatmap_points()
