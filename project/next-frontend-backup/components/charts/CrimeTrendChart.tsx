"use client";

import ReactECharts from "echarts-for-react";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSummary } from "@/hooks/useCrimeData";

const SERIES_COLORS = ["#F59E0B", "#DC2626", "#3B82F6", "#059669"];

export function CrimeTrendChart() {
  const { data, isLoading } = useSummary();

  const option = useMemo(() => {
    const rows = data?.crime_trends ?? [];
    const years = Array.from(new Set(rows.map((r) => r.Year))).sort();
    const heads = Array.from(new Set(rows.map((r) => r.Head)));

    const series = heads.map((head, i) => ({
      name: head,
      type: "line",
      smooth: true,
      symbol: "circle",
      symbolSize: 6,
      lineStyle: { width: 2.5, color: SERIES_COLORS[i % SERIES_COLORS.length] },
      itemStyle: { color: SERIES_COLORS[i % SERIES_COLORS.length] },
      data: years.map((y) => rows.find((r) => r.Year === y && r.Head === head)?.count ?? 0),
    }));

    return {
      grid: { left: 40, right: 16, top: 32, bottom: 32 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { fontSize: 11 } },
      xAxis: { type: "category", data: years, axisLine: { lineStyle: { color: "#E5E7EB" } } },
      yAxis: { type: "value", splitLine: { lineStyle: { color: "#F3F4F6" } } },
      series,
    };
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Crime Trends</CardTitle>
        <CardDescription>Incidents by category, year over year</CardDescription>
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
