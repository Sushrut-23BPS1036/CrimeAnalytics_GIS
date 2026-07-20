"use client";

import ReactECharts from "echarts-for-react";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSummary } from "@/hooks/useCrimeData";

const PALETTE = [
  "#FDE68A", "#FCD34D", "#F59E0B", "#F97316", "#EA580C",
  "#DC2626", "#B91C1C", "#991B1B", "#7F1D1D", "#FBBF24",
];

export function ZoneChart() {
  const { data, isLoading } = useSummary();

  const option = useMemo(() => {
    const rows = [...(data?.zone_stats ?? [])].sort((a, b) => b.count - a.count).slice(0, 10);

    return {
      tooltip: { trigger: "item" },
      legend: { orient: "vertical", right: 4, top: "middle", textStyle: { fontSize: 10 }, itemWidth: 10, itemHeight: 10 },
      series: [
        {
          type: "pie",
          radius: ["45%", "75%"],
          center: ["38%", "50%"],
          itemStyle: { borderColor: "#fff", borderWidth: 2 },
          label: { show: false },
          data: rows.map((r, i) => ({
            name: r.Zone_Name,
            value: r.count,
            itemStyle: { color: PALETTE[i % PALETTE.length] },
          })),
        },
      ],
    };
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Zone Statistics</CardTitle>
        <CardDescription>Share of incidents by zone</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-72 items-center justify-center text-xs text-muted-foreground">
            Loading…
          </div>
        ) : (
          <ReactECharts option={option} style={{ height: 288 }} />
        )}
      </CardContent>
    </Card>
  );
}
