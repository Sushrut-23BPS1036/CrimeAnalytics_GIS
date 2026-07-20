export interface Kpis {
  total_crimes: number;
  years_covered: number[];
  total_wards: number;
  total_zones: number;
  total_police_stations: number;
  crime_heads: number;
  unmapped_points: number;
}

export interface CrimeTrendRow {
  Year: number;
  Head: string;
  count: number;
}

export interface CrimeTypeRow {
  Head: string;
  Sub_Head: string;
  count: number;
}

export interface WardStatRow {
  Ward_No: number;
  Zone_Name: string;
  count: number;
}

export interface ZoneStatRow {
  Zone_Name: string;
  count: number;
}

export interface PoliceStationRow {
  PS_Name: string;
  District: string;
  count: number;
}

export interface VictimAnalytics {
  by_age_band: { band: string; count: number }[];
  by_sex: { sex: string; count: number }[];
  known_vs_unknown: { label: string; count: number }[];
  public_vs_private: { label: string; count: number }[];
}

export interface HeatmapPoint {
  lng: number;
  lat: number;
  weight: number;
}

export interface FilterOptions {
  years: number[];
  heads: string[];
  zones: string[];
  sexes: string[];
  known_unknown: string[];
  public_private: string[];
}

export interface FilterState {
  years: number[];
  heads: string[];
  zones: string[];
  sexes: string[];
}

export interface SummaryResponse {
  kpis: {
    total_crimes: number;
    total_wards: number;
    total_zones: number;
    total_police_stations: number;
  };
  crime_trends: CrimeTrendRow[];
  crime_types: CrimeTypeRow[];
  ward_stats: WardStatRow[];
  zone_stats: ZoneStatRow[];
  police_station_stats: PoliceStationRow[];
  victim_by_sex: { sex: string; count: number }[];
}
