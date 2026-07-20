

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useFilterStore } from "@/store/useFilterStore";

export function useFilterOptions() {
  return useQuery({ queryKey: ["filter-options"], queryFn: api.filterOptions });
}

export function useKpis() {
  return useQuery({ queryKey: ["kpis"], queryFn: api.kpis });
}

export function useSummary() {
  const filters = useFilterStore((s) => s.filters);
  return useQuery({
    queryKey: ["summary", filters],
    queryFn: () => api.summary(filters),
  });
}

export function useVictimAnalytics() {
  return useQuery({ queryKey: ["victims"], queryFn: api.victimAnalytics });
}

export function useWardBoundaries() {
  return useQuery({ queryKey: ["geo", "wards"], queryFn: () => api.geoBoundaries("wards") });
}

export function useZoneBoundaries() {
  return useQuery({ queryKey: ["geo", "zones"], queryFn: () => api.geoBoundaries("zones") });
}

export function useCmaBoundary() {
  return useQuery({ queryKey: ["geo", "cma"], queryFn: () => api.geoBoundaries("cma") });
}

export function useIncidentPoints() {
  const filters = useFilterStore((s) => s.filters);
  return useQuery({
    queryKey: ["incident-points", filters],
    queryFn: () => api.incidentPoints(filters),
  });
}

export function useRawPoints() {
  const filters = useFilterStore((s) => s.filters);
  return useQuery({
    queryKey: ["raw-points", filters],
    queryFn: () => api.rawPoints(filters),
  });
}
