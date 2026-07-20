# Backend — FastAPI

## Setup

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python etl.py                       # builds app/data/* (already included, re-run if raw data changes)
uvicorn app.main:app --reload --port 8000
```

Docs at http://localhost:8000/docs once running.

## Structure

```
backend/
├── etl.py                  one-time data prep: clean CSV, strip PII, spatial join, aggregate
├── app/
│   ├── main.py              FastAPI app + router registration
│   ├── models.py            optional SQLAlchemy/PostGIS schema (see root README)
│   ├── core/data.py         cached loaders for the pre-computed artifacts
│   ├── routers/
│   │   ├── geo.py           boundary GeoJSON + heatmap grid
│   │   ├── stats.py         KPIs, trends, crime types, ward/zone/PS stats, victim analytics
│   │   └── incidents.py     filtered, grid-aggregated map points
│   ├── data_raw/            the original CSV + GeoJSON (read-only inputs)
│   └── data/                ETL outputs the API actually serves (generated)
```

## Key endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/stats/kpis` | headline totals |
| `GET /api/stats/filter-options` | valid values for the filter sidebar |
| `GET /api/stats/summary?years=&heads=&zones=&sexes=` | full dashboard payload, recomputed for the active filters |
| `GET /api/stats/crime-trends` / `crime-types` / `wards` / `zones` / `police-stations` / `victims` | unfiltered static aggregates |
| `GET /api/geo/boundaries/{cma\|wards\|zones}` | boundary polygons for the map |
| `GET /api/geo/heatmap` | grid-aggregated density points (unfiltered) |
| `GET /api/incidents/points?years=&heads=&zones=&sexes=` | grid-aggregated density points (filtered) |

All incident-level data is aggregated to a coarse grid or grouped counts —
there is no endpoint that returns a single case's exact location or any
name/address field.
