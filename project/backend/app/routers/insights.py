import os
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional
from dotenv import load_dotenv

# We use google.generativeai
import google.generativeai as genai

load_dotenv()

router = APIRouter()

# Setup Gemini Client
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

class InsightRequest(BaseModel):
    mode: str = Field(..., description="'overall' or 'specific'")
    query: Optional[str] = Field(None, description="Search query if mode is 'specific'")

class InsightResponse(BaseModel):
    title: str
    explanation: str
    modelsUsed: List[str]
    supportingData: List[str]
    recommendations: List[str]

def load_json_safe(filepath: str):
    if os.path.exists(filepath):
        try:
            with open(filepath, 'r') as f:
                return json.load(f)
        except Exception:
            return None
    return None

@router.post("/generate", response_model=InsightResponse)
def generate_insights(req: InsightRequest):
    if not api_key:
        raise HTTPException(status_code=500, detail="Gemini API Key not configured on the backend.")

    public_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../frontend/public"))
    ward_risk = load_json_safe(os.path.join(public_dir, "ward_risk.geojson"))
    dbscan = load_json_safe(os.path.join(public_dir, "dbscan_hotspots.geojson"))
    anomalies = load_json_safe(os.path.join(public_dir, "anomalies.geojson"))
    forecast = load_json_safe(os.path.join(public_dir, "crime_forecast.json"))

    # To save tokens, we only pass a condensed version of the data
    context = {
        "wardRiskSummary": ward_risk.get("features", [])[:20] if ward_risk else "No ward data available",
        "anomaliesSummary": anomalies.get("features", [])[:10] if anomalies else "No anomaly data available",
        "forecastSummary": forecast if forecast else "No forecast data available",
    }

    schema_instruction = (
        "Return a strictly formatted JSON object matching this schema:\n"
        "{\n"
        '  "title": "...",\n'
        '  "explanation": "...",\n'
        '  "modelsUsed": ["..."],\n'
        '  "supportingData": ["..."],\n'
        '  "recommendations": ["..."]\n'
        "}\n"
    )

    if req.mode == "overall":
        prompt = (
            "You are an AI Crime Intelligence Assistant for the Chennai police department.\n"
            "Below is the latest output from our Machine Learning models (Ward Risk, Anomalies, Forecast).\n"
            f"DATA CONTEXT:\n{json.dumps(context)}\n\n"
            "Generate a 'City-Wide Strategic Outlook' summary. Do not mention DBSCAN.\n"
            "Focus on the highest risk wards and severe anomalies.\n"
            f"{schema_instruction}"
        )
    else:
        q = req.query or ""
        prompt = (
            "You are an AI Crime Intelligence Assistant for the Chennai police department.\n"
            "Below is the latest output from our Machine Learning models.\n"
            f"DATA CONTEXT:\n{json.dumps(context)}\n\n"
            f"The user has requested targeted intelligence regarding this specific query: '{q}'.\n"
            "Search the DATA CONTEXT for the best matches for this query (e.g. Ward name, zone, crime type, or anomaly location).\n"
            "If the query includes 'compare' or 'vs', compare the risk profiles of the specified areas.\n"
            "Generate targeted insights, providing dynamic recommendations based on the risk score and crime type.\n"
            "Do not mention DBSCAN.\n"
            f"{schema_instruction}"
        )

    try:
        model = genai.GenerativeModel("gemini-3.5-flash", generation_config={"response_mime_type": "application/json"})
        response = model.generate_content(prompt)
        
        # Parse the JSON response
        result_dict = json.loads(response.text)
        return InsightResponse(**result_dict)
    except Exception as e:
        print("Gemini API Error:", e)
        raise HTTPException(status_code=500, detail=str(e))
