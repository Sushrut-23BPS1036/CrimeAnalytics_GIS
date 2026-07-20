import { useMemo, useRef, useState, useEffect } from "react";
import Map, { NavigationControl, ScaleControl, Source, Layer, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";

import { useTheme } from "next-themes";
import type { LayerProps } from "react-map-gl/maplibre";

import { useFilterStore } from "@/store/useFilterStore";
import { useIncidentPoints, useRawPoints, useWardBoundaries, useZoneBoundaries, useSummary } from "@/hooks/useCrimeData";
import { Popup as CrimePopup } from "./Popup";
import { heatmapLayerStyle } from "./HeatmapLayer";
import { wardFillLayerStyle, wardLineLayerStyle } from "./WardLayer";
import { zoneFillLayerStyle, zoneLineLayerStyle } from "./ZoneLayer";

const BASEMAP_STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";
const BASEMAP_STYLE_DARK = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

export const pointLayerStyle: LayerProps = {
  id: "points-layer",
  type: "circle",
  paint: {
    "circle-radius": 4,
    "circle-color": "#fd8d3c",
    "circle-stroke-width": 1,
    "circle-stroke-color": "#ffffff",
    "circle-opacity": 0.8,
  },
};

export const dbscanLayerStyle: LayerProps = {
  id: "dbscan-layer",
  type: "circle",
  paint: {
    "circle-radius": 5,
    "circle-color": [
      "match",
      ["get", "cluster_id"],
      -1, "#aaaaaa", 
      "#e11d48" // crimson for clustered points
    ],
    "circle-opacity": 0.6,
  }
};

export const wardRiskFillLayerStyle: LayerProps = {
  id: "ward-risk-fill",
  type: "fill",
  paint: {
    "fill-color": [
      "interpolate",
      ["linear"],
      ["get", "risk_score"],
      0, "#fee5d9",
      50, "#fb6a4a",
      100, "#cb181d"
    ],
    "fill-opacity": 0.6,
  },
};

export const wardRiskLineLayerStyle: LayerProps = {
  id: "ward-risk-line",
  type: "line",
  paint: {
    "line-color": "#ffffff",
    "line-width": 1,
  },
};

const CHENNAI_CENTER = { longitude: 80.237, latitude: 13.067, zoom: 11 };

export function CrimeMap() {
  const mapRef = useRef<MapRef>(null);
  const { resolvedTheme } = useTheme();
  const basemapStyle = resolvedTheme === "dark" ? BASEMAP_STYLE_DARK : BASEMAP_STYLE_LIGHT;

  const { activeLayer, showWardBoundaries, showZoneBoundaries } = useFilterStore();


  const { data: points } = useIncidentPoints();
  const { data: rawPoints } = useRawPoints();
  const { data: summary } = useSummary();
  const { data: wards } = useWardBoundaries();
  const { data: zones } = useZoneBoundaries();
  
  const [hoverInfo, setHoverInfo] = useState<{
    lng: number;
    lat: number;
    label: string;
    count?: number;
    subLabel?: string;
    year?: number;
    zone?: string;
    ps?: string;
  } | null>(null);

  const dynamicWards = useMemo(() => {
    if (!wards || !summary) return wards;
    const wardCounts = new globalThis.Map(summary.ward_stats.map((w) => [String(w.Ward_No), w.count]));
    return {
      ...wards,
      features: wards.features.map((f: any) => ({
        ...f,
        properties: { ...f.properties, count: wardCounts.get(String(f.properties?.Ward_No)) ?? 0 },
      })),
    };
  }, [wards, summary]);

  const ZONE_MAPPING: Record<string, string> = {
    "Zone 1": "THIRUVOTTIYUR",
    "Zone 2": "MANALI",
    "Zone 3": "MADHAVARAM",
    "Zone 4": "TONDIARPET",
    "Zone 5": "ROYAPURAM",
    "Zone 6": "THIRU-VI-KA-NAGAR",
    "Zone 7": "AMBATTUR",
    "Zone 8": "ANNANAGAR",
    "Zone 9": "TEYNAMPET",
    "Zone 10": "KODAMBAKKAM",
    "Zone 11": "VALASARAVAKKAM",
    "Zone 12": "ALANDUR",
    "Zone 13": "ADYAR",
    "Zone 14": "PERUNGUDI",
    "Zone 15": "SOZHINGANALLUR",
    "St. Thomas Mount": "St. Thomas Mount",
  };

  const dynamicZones = useMemo(() => {
    if (!zones || !summary) return zones;
    const zoneCounts = new globalThis.Map(summary.zone_stats.map((z) => [z.Zone_Name, z.count]));
    return {
      ...zones,
      features: zones.features.map((f: any) => {
        const geojsonZoneName = f.properties?.["Zone Name"];
        const apiZoneName = geojsonZoneName ? ZONE_MAPPING[geojsonZoneName] : undefined;
        return {
          ...f,
          properties: { ...f.properties, count: apiZoneName ? (zoneCounts.get(apiZoneName) ?? 0) : 0 },
        };
      }),
    };
  }, [zones, summary]);

  const rawPointsGeoJSON = useMemo(() => {
    if (!rawPoints) return null;
    return {
      type: "FeatureCollection" as const,
      features: rawPoints.map((p) => ({
        type: "Feature" as const,
        properties: { Head: p.Head, Sub_Head: p.Sub_Head, Year: p.Year, Zone_Name: p.Zone_Name, PS_Name: p.PS_Name },
        geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
      })),
    };
  }, [rawPoints]);

  const heatmapGeoJSON = useMemo(() => {
    if (!points) return null;
    return {
      type: "FeatureCollection" as const,
      features: points.map((p) => ({
        type: "Feature" as const,
        properties: { weight: p.weight },
        geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
      })),
    };
  }, [points]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl">
      <Map
        ref={mapRef}
        initialViewState={CHENNAI_CENTER}
        mapStyle={basemapStyle}
        style={{ width: "100%", height: "100%" }}
        onMouseMove={(e) => {
          const feature = e.features?.[0];
          if (feature) {
            if (feature.layer.id === "points-layer") {
              setHoverInfo({
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                label: feature.properties?.Head ?? "Unknown",
                subLabel: feature.properties?.Sub_Head ?? "Unknown",
                year: feature.properties?.Year,
                zone: feature.properties?.Zone_Name,
                ps: feature.properties?.PS_Name,
              });
            } else if (feature.layer.id === "ward-fill") {
              setHoverInfo({
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                label: `Ward ${feature.properties?.Ward_No} · ${feature.properties?.Zone_Name}`,
                count: feature.properties?.count ?? 0,
              });
            } else if (feature.layer.id === "zone-fill") {
              const geojsonZoneName = feature.properties?.["Zone Name"];
              const mappedName = geojsonZoneName ? ZONE_MAPPING[geojsonZoneName] : undefined;
              
              setHoverInfo({
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                label: `Zone: ${mappedName || geojsonZoneName}`,
                count: feature.properties?.count ?? 0,
              });
            } else {
              setHoverInfo(null);
            }
          } else {
            setHoverInfo(null);
          }
        }}
        interactiveLayerIds={["points-layer", "ward-fill", "zone-fill"]}
      >
        <NavigationControl position="top-right" />
        <ScaleControl position="bottom-left" />

        {activeLayer === "heatmap" && heatmapGeoJSON && (
          <Source id="heatmap-src" type="geojson" data={heatmapGeoJSON}>
            <Layer {...heatmapLayerStyle} />
          </Source>
        )}

        {activeLayer === "points" && rawPointsGeoJSON && (
          <Source id="points-src" type="geojson" data={rawPointsGeoJSON}>
            <Layer {...pointLayerStyle} />
          </Source>
        )}

        {dynamicWards && (showWardBoundaries || activeLayer === "wards") && (
          <Source id="wards-src" type="geojson" data={dynamicWards}>
            <Layer {...wardFillLayerStyle} />
            <Layer {...wardLineLayerStyle} />
          </Source>
        )}

        {dynamicZones && (showZoneBoundaries || activeLayer === "zones") && (
          <Source id="zones-src" type="geojson" data={dynamicZones}>
            <Layer {...zoneFillLayerStyle} />
            <Layer {...zoneLineLayerStyle} />
          </Source>
        )}

        {hoverInfo && (
          <CrimePopup
            longitude={hoverInfo.lng}
            latitude={hoverInfo.lat}
            label={hoverInfo.label}
            subLabel={hoverInfo.subLabel}
            count={hoverInfo.count}
            year={hoverInfo.year}
            zone={hoverInfo.zone}
            ps={hoverInfo.ps}
          />
        )}
      </Map>
    </div>
  );
}
