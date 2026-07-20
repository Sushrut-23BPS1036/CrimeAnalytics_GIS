import type { LayerProps } from "react-map-gl/maplibre";

// Yellow -> Orange -> Red sequential palette for crime density, per design spec.
export const heatmapLayerStyle: LayerProps = {
  id: "crime-heatmap",
  type: "heatmap",
  paint: {
    "heatmap-weight": ["interpolate", ["linear"], ["get", "weight"], 0, 0, 40, 1],
    "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 10, 1, 15, 3],
    "heatmap-color": [
      "interpolate",
      ["linear"],
      ["heatmap-density"],
      0, "rgba(253,230,138,0)",
      0.2, "#FDE68A",
      0.4, "#F59E0B",
      0.6, "#F97316",
      0.8, "#DC2626",
      1, "#991B1B",
    ],
    "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 10, 12, 15, 28],
    "heatmap-opacity": 0.85,
  },
};
