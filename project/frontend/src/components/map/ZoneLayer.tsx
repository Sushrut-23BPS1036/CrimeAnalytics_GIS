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
      "#ffffb2",
      200,
      "#fecc5c",
      500,
      "#fd8d3c",
      1500,
      "#f03b20",
      4000,
      "#bd0026",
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
