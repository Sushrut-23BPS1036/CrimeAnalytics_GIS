import type { LayerProps } from "react-map-gl/maplibre";

export const zoneFillLayerStyle: LayerProps = {
  id: "zone-fill",
  type: "fill",
  paint: {
    "fill-color": [
      "interpolate",
      ["linear"],
      ["get", "count"],
      0,
      "#f2f0f7",
      200,
      "#dadaeb",
      500,
      "#bcbddc",
      1000,
      "#9e9ac8",
      2000,
      "#756bb1",
      4000,
      "#54278f",
    ],
    "fill-opacity": 0.7,
  },
};

export const zoneLineLayerStyle: LayerProps = {
  id: "zone-line",
  type: "line",
  paint: {
    "line-color": "#ffffff",
    "line-width": 1.0,
    "line-opacity": 0.9,
  },
};
