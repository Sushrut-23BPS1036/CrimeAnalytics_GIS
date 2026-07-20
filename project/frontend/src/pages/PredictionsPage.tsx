import { useEffect } from "react";

import { AiInsights } from "@/components/dashboard/AiInsights";
import { PredictionMap } from "@/components/map/PredictionMap";
import { useFilterStore } from "@/store/useFilterStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function PredictionsPage() {
  const {
    showWardRiskLayer,
    toggleWardRiskLayer,
    showAnomaliesLayer,
    toggleAnomaliesLayer,
    setActiveLayer,
    selectedWardRiskCategory,
    setSelectedWardRiskCategory
  } = useFilterStore();
  
  useEffect(() => {
    setActiveLayer("none");
  }, [setActiveLayer]);

  return (
    <div className="container flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Crime Predictions
        </h1>
        <p className="text-sm text-muted-foreground">
          Static models for ward risks.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        <div className="flex flex-col gap-6 order-2 lg:order-1">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Prediction Models</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">

              <Button 
                variant={showWardRiskLayer ? "default" : "outline"} 
                onClick={toggleWardRiskLayer}
                className="w-full justify-start text-left"
              >
                <div className="flex flex-col gap-1 items-start">
                  <span className="font-medium">Ward Risk Model</span>
                  <span className="text-xs font-normal opacity-70">
                    Static ward risk assessment
                  </span>
                </div>
              </Button>

              {showWardRiskLayer && (
                <div className="flex flex-col gap-2 pl-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Crime Category
                  </label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={selectedWardRiskCategory}
                    onChange={(e) => setSelectedWardRiskCategory(e.target.value)}
                  >
                    <option value="Property Crime">Property Crime</option>
                    <option value="Bodily Offence">Bodily Offence</option>
                    <option value="CAWC">CAWC</option>
                    <option value="Murder">Murder</option>
                  </select>
                </div>
              )}

              <Button 
                variant={showAnomaliesLayer ? "default" : "outline"} 
                onClick={toggleAnomaliesLayer}
                className="w-full justify-start text-left"
              >
                <div className="flex flex-col gap-1 items-start">
                  <span className="font-medium">Anomaly Detection</span>
                  <span className="text-xs font-normal opacity-70">
                    Spatiotemporal crime anomalies
                  </span>
                </div>
              </Button>
            </CardContent>
          </Card>

          <AiInsights />
        </div>

        <div className="order-1 lg:order-2">
          <div className="relative h-[600px] w-full rounded-xl overflow-hidden border border-border shadow-sm">
            <PredictionMap />
          </div>
        </div>
      </div>
    </div>
  );
}
