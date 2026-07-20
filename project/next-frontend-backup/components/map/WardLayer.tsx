import type { LayerProps } from "react-map-gl/maplibre";

export const wardFillLayerStyle: LayerProps = {
  id: "ward-fill",
  type: "fill",
  paint: {
    "fill-color": [
      "interpolate",
      ["linear"],
      ["get", "count"],
      0,
      "#eff3ff",
      50,
      "#c6dbef",
      150,
      "#9ecae1",
      300,
      "#6baed6",
      500,
      "#3182bd",
      1000,
      "#08519c",
    ],
    "fill-opacity": 0.7,
  },
};

export const wardLineLayerStyle: LayerProps = {
  id: "ward-line",
  type: "line",
  paint: {
    "line-color": "#ffffff",
    "line-width": 0.5,
    "line-opacity": 0.8,
  },
};
