"use client";

import { Popup as MapPopup } from "react-map-gl/maplibre";

interface Props {
  longitude: number;
  latitude: number;
  label: string;
  count: number;
}

export function Popup({ longitude, latitude, label, count }: Props) {
  return (
    <MapPopup
      longitude={longitude}
      latitude={latitude}
      closeButton={false}
      closeOnClick={false}
      offset={12}
      className="z-50"
    >
      <div className="px-3 py-2">
        <div className="text-xs font-semibold text-foreground">{label}</div>
        {count > 0 && (
          <div className="text-xs text-muted-foreground">{count.toLocaleString()} incidents</div>
        )}
      </div>
    </MapPopup>
  );
}
