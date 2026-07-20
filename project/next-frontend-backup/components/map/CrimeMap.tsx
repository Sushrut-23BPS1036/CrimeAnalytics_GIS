"use client";

import { useMemo, useRef, useState } from "react";
import Map, { NavigationControl, ScaleControl, MapRef, Source, Layer } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";

import { useFilterStore } from "@/store/useFilterStore";
import { useIncidentPoints, useWardBoundaries, useZoneBoundaries } from "@/hooks/useCrimeData";
import { Popup as CrimePopup } from "./Popup";
import { heatmapLayerStyle } from "./HeatmapLayer";
import { wardFillLayerStyle, wardLineLayerStyle } from "./WardLayer";
import { zoneFillLayerStyle, zoneLineLayerStyle } from "./ZoneLayer";

const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

const CHENNAI_CENTER = { longitude: 80.237, latitude: 13.067, zoom: 11 };

export function CrimeMap() {
  const mapRef = useRef<MapRef>(null);
  const { activeLayer, showWardBoundaries, showZoneBoundaries } = useFilterStore();
  const { data: points } = useIncidentPoints();
  const { data: wards } = useWardBoundaries();
  const { data: zones } = useZoneBoundaries();
  const [hoverInfo, setHoverInfo] = useState<{
    lng: number;
    lat: number;
    label: string;
    count: number;
  } | null>(null);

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
        mapStyle={BASEMAP_STYLE}
        style={{ width: "100%", height: "100%" }}
        onMouseMove={(e) => {
          const feature = e.features?.[0];
          if (feature) {
            if (feature.layer.id === "ward-fill") {
              setHoverInfo({
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                label: `Ward ${feature.properties?.Ward_No} · ${feature.properties?.Zone_Name}`,
                count: feature.properties?.count ?? 0,
              });
            } else if (feature.layer.id === "zone-fill") {
              setHoverInfo({
                lng: e.lngLat.lng,
                lat: e.lngLat.lat,
                label: `Zone: ${feature.properties?.Zone_Name}`,
                count: feature.properties?.count ?? 0,
              });
            } else {
              setHoverInfo(null);
            }
          } else {
            setHoverInfo(null);
          }
        }}
        interactiveLayerIds={["ward-fill", "zone-fill"]}
      >
        <NavigationControl position="top-right" />
        <ScaleControl position="bottom-left" />

        {activeLayer === "heatmap" && heatmapGeoJSON && (
          <Source id="heatmap-src" type="geojson" data={heatmapGeoJSON}>
            <Layer {...heatmapLayerStyle} />
          </Source>
        )}

        {wards && (showWardBoundaries || activeLayer === "wards") && (
          <Source id="wards-src" type="geojson" data={wards}>
            <Layer {...wardFillLayerStyle} />
            <Layer {...wardLineLayerStyle} />
          </Source>
        )}

        {zones && (showZoneBoundaries || activeLayer === "zones") && (
          <Source id="zones-src" type="geojson" data={zones}>
            <Layer {...zoneFillLayerStyle} />
            <Layer {...zoneLineLayerStyle} />
          </Source>
        )}

        {hoverInfo && (
          <CrimePopup
            longitude={hoverInfo.lng}
            latitude={hoverInfo.lat}
            label={hoverInfo.label}
            count={hoverInfo.count}
          />
        )}
      </Map>
    </div>
  );
}
