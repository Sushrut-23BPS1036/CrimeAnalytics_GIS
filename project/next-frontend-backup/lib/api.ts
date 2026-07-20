import type {
  CrimeTrendRow,
  CrimeTypeRow,
  FilterOptions,
  FilterState,
  HeatmapPoint,
  Kpis,
  PoliceStationRow,
  SummaryResponse,
  VictimAnalytics,
  WardStatRow,
  ZoneStatRow,
} from "@/types/crime";

const BASE = "/api";

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Request failed (${res.status}): ${url}`);
  }
  return res.json() as Promise<T>;
}

function buildQuery(filters: FilterState): string {
  const params = new URLSearchParams();
  filters.years?.forEach((y) => params.append("years", String(y)));
  filters.heads?.forEach((h) => params.append("heads", h));
  filters.zones?.forEach((z) => params.append("zones", z));
  filters.sexes?.forEach((s) => params.append("sexes", s));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  kpis: () => getJSON<Kpis>(`${BASE}/stats/kpis`),
  crimeTrends: () => getJSON<CrimeTrendRow[]>(`${BASE}/stats/crime-trends`),
  crimeTypes: () => getJSON<CrimeTypeRow[]>(`${BASE}/stats/crime-types`),
  wardStats: () => getJSON<WardStatRow[]>(`${BASE}/stats/wards`),
  zoneStats: () => getJSON<ZoneStatRow[]>(`${BASE}/stats/zones`),
  policeStationStats: () => getJSON<PoliceStationRow[]>(`${BASE}/stats/police-stations`),
  victimAnalytics: () => getJSON<VictimAnalytics>(`${BASE}/stats/victims`),
  filterOptions: () => getJSON<FilterOptions>(`${BASE}/stats/filter-options`),
  summary: (filters: FilterState) =>
    getJSON<SummaryResponse>(`${BASE}/stats/summary${buildQuery(filters)}`),

  geoBoundaries: (layer: "cma" | "wards" | "zones") =>
    getJSON<GeoJSON.FeatureCollection>(`${BASE}/geo/boundaries/${layer}`),
  heatmap: () => getJSON<HeatmapPoint[]>(`${BASE}/geo/heatmap`),
  incidentPoints: (filters: FilterState) =>
    getJSON<HeatmapPoint[]>(`${BASE}/incidents/points${buildQuery(filters)}`),
};
