import { useRef, useState, useEffect } from "react";
import Map, { NavigationControl, ScaleControl, Source, Layer, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";

import { useTheme } from "next-themes";
import type { LayerProps } from "react-map-gl/maplibre";

import { useFilterStore } from "@/store/useFilterStore";
import { Popup as CrimePopup } from "./Popup";
import { useWardBoundaries } from "@/hooks/useCrimeData";
import { wardLineLayerStyle } from "./WardLayer";

const BASEMAP_STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";
const BASEMAP_STYLE_DARK = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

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

export const anomaliesLayerStyle: LayerProps = {
  id: "anomalies-layer",
  type: "circle",
  paint: {
    "circle-radius": [
      "interpolate",
      ["linear"],
      ["get", "anomaly_score"],
      0, 4,
      50, 6,
      100, 10
    ],
    "circle-color": [
      "interpolate",
      ["linear"],
      ["get", "anomaly_score"],
      0, "#3b82f6", // Blue for normal
      50, "#f59e0b", // Orange for moderately anomalous
      100, "#dc2626" // Red for highly anomalous
    ],
    "circle-opacity": 0.8,
    "circle-stroke-width": 1,
    "circle-stroke-color": "#ffffff",
  }
};

const CHENNAI_CENTER = { longitude: 80.237, latitude: 13.067, zoom: 11 };

export function PredictionMap() {
  const mapRef = useRef<MapRef>(null);
  const { resolvedTheme } = useTheme();
  const basemapStyle = resolvedTheme === "dark" ? BASEMAP_STYLE_DARK : BASEMAP_STYLE_LIGHT;

  const { showWardRiskLayer, selectedWardRiskCategory, showAnomaliesLayer } = useFilterStore();
  
  const [wardRiskData, setWardRiskData] = useState<any>(null);
  const [anomaliesData, setAnomaliesData] = useState<any>(null);

  useEffect(() => {
    if (showWardRiskLayer && !wardRiskData) {
      fetch("/ward_risk.geojson")
        .then(res => res.json())
        .then(setWardRiskData)
        .catch(console.error);
    }
  }, [showWardRiskLayer, wardRiskData]);

  useEffect(() => {
    if (showAnomaliesLayer && !anomaliesData) {
      fetch("/anomalies.geojson")
        .then(res => res.json())
        .then(setAnomaliesData)
        .catch(console.error);
    }
  }, [showAnomaliesLayer, anomaliesData]);

  const { data: wards } = useWardBoundaries();
  
  const [hoverInfo, setHoverInfo] = useState<{
    lng: number;
    lat: number;
    label: string;
    subLabel?: string;
  } | null>(null);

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
            if (feature.layer.id === "ward-risk-fill") {
              setHoverInfo({
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                label: `${feature.properties?.ward_name} - ${feature.properties?.crime_type}`,
                subLabel: `${feature.properties?.risk_category} (${feature.properties?.risk_score?.toFixed(1) || 0}%)`
              });
            } else if (feature.layer.id === "anomalies-layer") {
              setHoverInfo({
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                label: `Anomaly: ${feature.properties?.anomaly_type}`,
                subLabel: `Score: ${feature.properties?.anomaly_score?.toFixed(2)} | ${feature.properties?.Head}`
              });
            } else {
              setHoverInfo(null);
            }
          } else {
            setHoverInfo(null);
          }
        }}
        interactiveLayerIds={["ward-risk-fill", "anomalies-layer"]}
      >
        <NavigationControl position="top-right" />
        <ScaleControl position="bottom-left" />

        {/* Base Ward Boundaries just for context if needed, but ward risk will cover them */}
        {!showWardRiskLayer && wards && (
          <Source id="base-wards-src" type="geojson" data={wards}>
            <Layer {...wardLineLayerStyle} id="base-ward-lines" paint={{ "line-color": "#555", "line-opacity": 0.3 }} />
          </Source>
        )}

        {showWardRiskLayer && wardRiskData && (
          <Source id="ward-risk-src" type="geojson" data={wardRiskData}>
            <Layer {...wardRiskFillLayerStyle} filter={["==", "crime_type", selectedWardRiskCategory]} />
            <Layer {...wardRiskLineLayerStyle} filter={["==", "crime_type", selectedWardRiskCategory]} />
          </Source>
        )}

        {showAnomaliesLayer && anomaliesData && (
          <Source id="anomalies-src" type="geojson" data={anomaliesData}>
            <Layer {...anomaliesLayerStyle} />
          </Source>
        )}

        {hoverInfo && (
          <CrimePopup
            longitude={hoverInfo.lng}
            latitude={hoverInfo.lat}
            label={hoverInfo.label}
            subLabel={hoverInfo.subLabel}
          />
        )}
      </Map>
    </div>
  );
}
