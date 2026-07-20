import { create } from "zustand";
import type { FilterState } from "@/types/crime";

export type MapLayer = "heatmap" | "points" | "wards" | "zones" | "none";

interface FilterStore {
  filters: FilterState;
  activeLayer: MapLayer;
  showWardBoundaries: boolean;
  showZoneBoundaries: boolean;
  setYears: (years: number[]) => void;
  setHeads: (heads: string[]) => void;
  setZones: (zones: string[]) => void;
  setSexes: (sexes: string[]) => void;
  toggleYear: (year: number) => void;
  toggleHead: (head: string) => void;
  toggleZone: (zone: string) => void;
  toggleSex: (sex: string) => void;
  setActiveLayer: (layer: MapLayer) => void;
  toggleWardBoundaries: () => void;
  toggleZoneBoundaries: () => void;
  showWardRiskLayer: boolean;
  toggleWardRiskLayer: () => void;
  showAnomaliesLayer: boolean;
  toggleAnomaliesLayer: () => void;
  selectedWardRiskCategory: string;
  setSelectedWardRiskCategory: (category: string) => void;
  resetFilters: () => void;
}

const emptyFilters: FilterState = { years: [], heads: [], zones: [], sexes: [] };

function toggleInArray<T>(arr: T[], value: T): T[] {
  return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
}

export const useFilterStore = create<FilterStore>((set) => ({
  filters: emptyFilters,
  activeLayer: "none",
  showWardBoundaries: true,
  showZoneBoundaries: false,

  setYears: (years) => set((s) => ({ filters: { ...s.filters, years } })),
  setHeads: (heads) => set((s) => ({ filters: { ...s.filters, heads } })),
  setZones: (zones) => set((s) => ({ filters: { ...s.filters, zones } })),
  setSexes: (sexes) => set((s) => ({ filters: { ...s.filters, sexes } })),

  toggleYear: (year) =>
    set((s) => ({ filters: { ...s.filters, years: toggleInArray(s.filters.years, year) } })),
  toggleHead: (head) =>
    set((s) => ({ filters: { ...s.filters, heads: toggleInArray(s.filters.heads, head) } })),
  toggleZone: (zone) =>
    set((s) => ({ filters: { ...s.filters, zones: toggleInArray(s.filters.zones, zone) } })),
  toggleSex: (sex) =>
    set((s) => ({ filters: { ...s.filters, sexes: toggleInArray(s.filters.sexes, sex) } })),

  showWardRiskLayer: false,
  toggleWardRiskLayer: () => set((s) => ({ showWardRiskLayer: !s.showWardRiskLayer })),
  showAnomaliesLayer: false,
  toggleAnomaliesLayer: () => set((s) => ({ showAnomaliesLayer: !s.showAnomaliesLayer })),
  selectedWardRiskCategory: "Property Crime",
  setSelectedWardRiskCategory: (category) => set({ selectedWardRiskCategory: category }),
  
  setActiveLayer: (activeLayer) => set({ activeLayer }),
  toggleWardBoundaries: () => set((s) => ({ showWardBoundaries: !s.showWardBoundaries })),
  toggleZoneBoundaries: () => set((s) => ({ showZoneBoundaries: !s.showZoneBoundaries })),
  resetFilters: () => set({ filters: emptyFilters }),
}));
