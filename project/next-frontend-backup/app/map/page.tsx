import { KPISection } from "@/components/dashboard/KPISection";
import { Filters } from "@/components/dashboard/Filters";
import { LayerControl } from "@/components/dashboard/LayerControl";
import { CrimeMap } from "@/components/map/CrimeMap";

export default function MapPage() {
  return (
    <div className="container flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Crime Analytics Map
        </h1>
        <p className="text-sm text-muted-foreground">
          Chennai Metropolitan Area &middot; 2016 – 2022 &middot; aggregated, non-identifying data only
        </p>
      </div>

      <KPISection />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <div className="order-2 lg:order-1">
          <Filters />
        </div>

        <div className="order-1 lg:order-2">
          <div className="relative h-[600px] w-full">
            <LayerControl />
            <CrimeMap />
          </div>
        </div>
      </div>
    </div>
  );
}
