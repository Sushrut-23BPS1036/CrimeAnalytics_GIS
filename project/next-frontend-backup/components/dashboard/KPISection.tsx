"use client";

import { Card, CardContent } from "@/components/ui/card";
import { useSummary } from "@/hooks/useCrimeData";
import { compactNumber, formatNumber } from "@/lib/utils";
import { AlertTriangle, Building2, MapPinned, ShieldAlert } from "lucide-react";

const ICONS = [ShieldAlert, MapPinned, Building2, AlertTriangle];

export function KPISection() {
  const { data, isLoading } = useSummary();

  const cards = [
    { label: "Total Incidents", value: data?.kpis.total_crimes },
    { label: "Wards Affected", value: data?.kpis.total_wards },
    { label: "Zones Affected", value: data?.kpis.total_zones },
    { label: "Police Stations", value: data?.kpis.total_police_stations },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {cards.map((card, i) => {
        const Icon = ICONS[i];
        return (
          <Card key={card.label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                  {isLoading || card.value === undefined
                    ? "—"
                    : card.value > 9999
                      ? compactNumber(card.value)
                      : formatNumber(card.value)}
                </p>
              </div>
              <div className="rounded-lg bg-accent p-2.5 text-accent-foreground">
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
