"use client";

import ReactECharts from "echarts-for-react";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSummary } from "@/hooks/useCrimeData";

export function PoliceStationChart() {
  const { data, isLoading } = useSummary();

  const option = useMemo(() => {
    const rows = [...(data?.police_station_stats ?? [])]
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    return {
      grid: { left: 140, right: 24, top: 10, bottom: 10 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      xAxis: { type: "value", splitLine: { lineStyle: { color: "#F3F4F6" } } },
      yAxis: {
        type: "category",
        data: rows.map((r) => r.PS_Name).reverse(),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { fontSize: 10 },
      },
      series: [
        {
          type: "bar",
          data: rows.map((r) => r.count).reverse(),
          itemStyle: { color: "#3B82F6", borderRadius: [0, 4, 4, 0] },
          barWidth: 14,
        },
      ],
    };
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Police Station Statistics</CardTitle>
        <CardDescription>Incident load by station jurisdiction</CardDescription>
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
