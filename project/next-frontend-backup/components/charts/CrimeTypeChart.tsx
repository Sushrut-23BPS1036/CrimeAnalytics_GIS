"use client";

import ReactECharts from "echarts-for-react";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSummary } from "@/hooks/useCrimeData";

export function CrimeTypeChart() {
  const { data, isLoading } = useSummary();

  const option = useMemo(() => {
    const rows = [...(data?.crime_types ?? [])].sort((a, b) => b.count - a.count).slice(0, 10);
    const max = Math.max(...rows.map((r) => r.count), 1);

    return {
      grid: { left: 140, right: 24, top: 10, bottom: 10 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      xAxis: { type: "value", splitLine: { lineStyle: { color: "#F3F4F6" } } },
      yAxis: {
        type: "category",
        data: rows.map((r) => r.Sub_Head).reverse(),
        axisTick: { show: false },
        axisLine: { show: false },
      },
      series: [
        {
          type: "bar",
          data: rows
            .map((r) => ({
              value: r.count,
              itemStyle: {
                color: {
                  type: "linear",
                  x: 0,
                  y: 0,
                  x2: 1,
                  y2: 0,
                  colorStops: [
                    { offset: 0, color: "#FDE68A" },
                    { offset: 0.5, color: "#F59E0B" },
                    { offset: 1, color: r.count / max > 0.7 ? "#DC2626" : "#F97316" },
                  ],
                },
                borderRadius: [0, 4, 4, 0],
              },
            }))
            .reverse(),
          barWidth: 14,
        },
      ],
    };
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Crime Types</CardTitle>
        <CardDescription>Top sub-categories by incident count</CardDescription>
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
