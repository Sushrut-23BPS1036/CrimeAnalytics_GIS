# Chennai Crime Analytics Platform

A GIS crime analytics dashboard for the Chennai Metropolitan Area — MapLibre
map with ward/zone choropleth + density heatmap, filterable KPIs, and an
analytics dashboard (trends, crime types, ward/zone/police-station stats,
victim demographics) powered by Gemini AI Insights.

```
project/
├── backend/    FastAPI service — serves aggregated, non-PII crime data + Gemini LLM
└── frontend/   React (Vite) dashboard
```

## Data & privacy

The source CSV contains raw case records with victim/complainant/accused names and 
free-text addresses. **None of that ever reaches the API or the frontend.** `backend/etl.py`:

1. Drops every PII column (names, addresses, case narrative text) at load time.
2. Cleans and geocodes each incident, spatially joins it to its Ward/Zone polygon.
3. Produces only **aggregated** artifacts — counts by ward/zone/year/category,
   which is what the API serves.

## Quick start

**1. Backend** (generates the data once, then serves the API on :8000)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python etl.py            # one-time: builds app/data/* from the raw CSV + GeoJSON
uvicorn app.main:app --reload --port 8000
```

*Note: You will need a `.env` file in the `backend` folder containing `GEMINI_API_KEY` for AI insights.*

**2. Frontend** (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Deployment (Production)

The repository is configured for immediate deployment to Vercel and Render.

### 1. Deploy the Backend (Render)
Render reads the `render.yaml` file in the repository root to automatically deploy the FastAPI service.
1. Connect this repository to your Render account as a **Blueprint** or **Web Service**.
2. Render will automatically use `uvicorn` and `pip install -r requirements.txt`.
3. In the Render Dashboard, go to your new service's **Environment** tab and add your `GEMINI_API_KEY`.
4. Copy the deployed Render URL (e.g., `https://chennai-crime-api.onrender.com`).

### 2. Deploy the Frontend (Vercel)
Vercel handles React/Vite SPAs natively.
1. Import the repository into your Vercel dashboard.
2. Set the **Framework Preset** to `Vite` (if not auto-detected).
3. Set the **Root Directory** to `project/frontend`.
4. Add an Environment Variable:
   - Name: `VITE_API_URL`
   - Value: The URL from your Render backend deployment (e.g., `https://chennai-crime-api.onrender.com`).
5. Click **Deploy**. Vercel will build the frontend and host it globally.

## Scaling notes

- The API reads pre-computed JSON (`frontend/public/`) and `app/data/` produced by `etl.py` — no database required.
- Re-run `python etl.py` any time the raw CSV/GeoJSON changes.
