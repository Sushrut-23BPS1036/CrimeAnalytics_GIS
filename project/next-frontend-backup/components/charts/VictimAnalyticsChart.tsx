"use client";

import ReactECharts from "echarts-for-react";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useVictimAnalytics } from "@/hooks/useCrimeData";

export function VictimAnalyticsChart() {
  const { data, isLoading } = useVictimAnalytics();

  const ageOption = useMemo(() => {
    const rows = data?.by_age_band ?? [];
    return {
      grid: { left: 44, right: 16, top: 10, bottom: 24 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      xAxis: { type: "category", data: rows.map((r) => r.band), axisLabel: { fontSize: 10 } },
      yAxis: { type: "value", splitLine: { lineStyle: { color: "#F3F4F6" } } },
      series: [
        {
          type: "bar",
          data: rows.map((r) => r.count),
          itemStyle: { color: "#F59E0B", borderRadius: [4, 4, 0, 0] },
          barWidth: "55%",
        },
      ],
    };
  }, [data]);

  const sexOption = useMemo(() => {
    const rows = data?.by_sex ?? [];
    const colors: Record<string, string> = {
      Male: "#3B82F6",
      Female: "#F97316",
      Transgender: "#059669",
      Unknown: "#9CA3AF",
    };
    return {
      tooltip: { trigger: "item" },
      legend: { bottom: 0, textStyle: { fontSize: 10 } },
      series: [
        {
          type: "pie",
          radius: ["40%", "70%"],
          label: { fontSize: 10 },
          data: rows.map((r) => ({ name: r.sex, value: r.count, itemStyle: { color: colors[r.sex] ?? "#9CA3AF" } })),
        },
      ],
    };
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Victim Analytics</CardTitle>
        <CardDescription>Aggregated victim demographics — no individual records are stored or displayed</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-72 items-center justify-center text-xs text-muted-foreground">
            Loading…
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">By age band</p>
              <ReactECharts option={ageOption} style={{ height: 240 }} />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">By sex</p>
              <ReactECharts option={sexOption} style={{ height: 240 }} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
