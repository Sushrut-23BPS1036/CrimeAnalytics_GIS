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
      "#ffffb2", // yellow
      50,
      "#fecc5c", // amber
      150,
      "#fd8d3c", // orange
      300,
      "#f03b20", // red
      1000,
      "#bd0026", // darkred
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
