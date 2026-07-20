# Frontend — Next.js 15

## Setup

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL if backend isn't on :8000
npm run dev
```

Requires the FastAPI backend running (see `../backend/README.md`) — `next.config.mjs`
rewrites `/api/*` to it.

## Structure

```
app/
├── dashboard/   main dashboard (KPIs, filters, map, analytics grid)
├── map/         full-screen map view
├── analytics/   tabbed deep-dive charts
├── layout.tsx   root layout: navbar, React Query provider
└── page.tsx     redirects to /dashboard

components/
├── map/         CrimeMap (MapLibre), Heatmap/Ward/Zone layer styles, Popup
├── dashboard/   KPISection, Filters, SearchBar, LayerControl
├── charts/      ECharts wrappers: trend, crime-type, ward, zone, police-station, victims
├── ui/          shadcn/ui-style primitives (card, button, badge, checkbox, tabs, separator)
└── common/      Navbar, QueryProvider

store/useFilterStore.ts   Zustand: active filters + map layer/boundary toggles
hooks/useCrimeData.ts     React Query hooks wrapping lib/api.ts
lib/api.ts                typed fetch client for the FastAPI backend
types/crime.ts            shared TS types matching the API response shapes
```

## Notes

- Filters (year, crime category, zone, victim sex) live in the Zustand store
  and drive `GET /api/stats/summary` — every chart and KPI card re-derives
  from that one filtered payload, so they stay in sync.
- The map defaults to the density heatmap layer; switch to the ward
  choropleth or toggle zone boundaries via the in-map `LayerControl` panel.
- Basemap is OpenFreeMap (no API key needed). Swap `BASEMAP_STYLE` in
  `components/map/CrimeMap.tsx` for a MapTiler style + key if you'd rather
  use that.
