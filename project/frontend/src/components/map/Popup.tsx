

import { Popup as MapPopup } from "react-map-gl/maplibre";

interface Props {
  longitude: number;
  latitude: number;
  label: string;
  count?: number;
  subLabel?: string;
  year?: number;
  zone?: string;
  ps?: string;
}

export function Popup({ longitude, latitude, label, count, subLabel, year, zone, ps }: Props) {
  return (
    <MapPopup
      longitude={longitude}
      latitude={latitude}
      closeButton={false}
      closeOnClick={false}
      offset={12}
      className="z-50"
    >
      <div className="px-3 py-2 max-w-[250px]">
        <div className="text-xs font-semibold text-foreground break-words">{label}</div>
        {subLabel && <div className="text-[10px] text-muted-foreground break-words leading-tight mt-1">{subLabel}</div>}
        {count !== undefined && count > 0 && (
          <div className="text-xs text-muted-foreground mt-1">{count.toLocaleString()} incidents</div>
        )}
        {(year || zone || ps) && (
          <div className="mt-2 flex flex-col gap-0.5 border-t border-border pt-1.5 text-[10px] text-muted-foreground">
            {year && <div>Year: {year}</div>}
            {zone && <div>Zone: {zone}</div>}
            {ps && <div>Station: {ps}</div>}
          </div>
        )}
      </div>
    </MapPopup>
  );
}
