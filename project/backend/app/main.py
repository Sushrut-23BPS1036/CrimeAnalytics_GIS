from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import geo, stats, incidents, predictions, insights

app = FastAPI(
    title="Chennai Crime Analytics API",
    description="Aggregated, non-PII crime analytics for the Chennai Metropolitan Area.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(geo.router, prefix="/api/geo", tags=["geo"])
app.include_router(stats.router, prefix="/api/stats", tags=["stats"])
app.include_router(incidents.router, prefix="/api/incidents", tags=["incidents"])
app.include_router(predictions.router, prefix="/api/predictions", tags=["predictions"])
app.include_router(insights.router, prefix="/api/insights", tags=["insights"])


@app.get("/api/health")
def health():
    return {"status": "ok"}
