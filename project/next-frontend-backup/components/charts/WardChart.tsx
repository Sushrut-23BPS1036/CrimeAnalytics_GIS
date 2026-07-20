"use client";

import ReactECharts from "echarts-for-react";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSummary } from "@/hooks/useCrimeData";

export function WardChart() {
  const { data, isLoading } = useSummary();

  const option = useMemo(() => {
    const rows = [...(data?.ward_stats ?? [])].sort((a, b) => b.count - a.count).slice(0, 12);

    return {
      grid: { left: 48, right: 16, top: 10, bottom: 48 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      xAxis: {
        type: "category",
        data: rows.map((r) => `Ward ${r.Ward_No}`),
        axisLabel: { rotate: 45, fontSize: 10 },
      },
      yAxis: { type: "value", splitLine: { lineStyle: { color: "#F3F4F6" } } },
      series: [
        {
          type: "bar",
          data: rows.map((r) => r.count),
          itemStyle: { color: "#F97316", borderRadius: [4, 4, 0, 0] },
          barWidth: "60%",
        },
      ],
    };
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ward Statistics</CardTitle>
        <CardDescription>Highest-incident wards (current filters)</CardDescription>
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
