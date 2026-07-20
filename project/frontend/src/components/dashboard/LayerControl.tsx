

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useFilterStore, type MapLayer } from "@/store/useFilterStore";
import { Flame, Hexagon, Map as MapIcon, MapPin, EyeOff } from "lucide-react";

const LAYERS: { id: MapLayer; label: string; icon: typeof Flame }[] = [
  { id: "heatmap", label: "Density Heatmap", icon: Flame },
  { id: "points", label: "Raw Points", icon: MapPin },
  { id: "wards", label: "Ward Choropleth", icon: Hexagon },
  { id: "zones", label: "Zone Overview", icon: MapIcon },
  { id: "none", label: "None", icon: EyeOff as any },
];

export function LayerControl() {
  const {
    activeLayer,
    setActiveLayer,
    showWardBoundaries,
    toggleWardBoundaries,
    showZoneBoundaries,
    toggleZoneBoundaries,
  } = useFilterStore();

  return (
    <Card className="absolute left-3 top-3 z-10 w-56 p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Map Layers
      </p>
      <div className="flex flex-col gap-1">
        {LAYERS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant={activeLayer === id ? "subtle" : "ghost"}
            size="sm"
            className="justify-start gap-2"
            onClick={() => setActiveLayer(id)}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </Button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2 border-t border-border pt-2">
        <label className="flex items-center gap-2 text-xs text-foreground">
          <Checkbox checked={showWardBoundaries} onCheckedChange={toggleWardBoundaries} />
          Ward boundaries
        </label>
        <label className="flex items-center gap-2 text-xs text-foreground">
          <Checkbox checked={showZoneBoundaries} onCheckedChange={toggleZoneBoundaries} />
          Zone boundaries
        </label>
      </div>
    </Card>
  );
}
