"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Filters } from "@/components/dashboard/Filters";
import { CrimeTrendChart } from "@/components/charts/CrimeTrendChart";
import { CrimeTypeChart } from "@/components/charts/CrimeTypeChart";
import { WardChart } from "@/components/charts/WardChart";
import { ZoneChart } from "@/components/charts/ZoneChart";
import { PoliceStationChart } from "@/components/charts/PoliceStationChart";
import { VictimAnalyticsChart } from "@/components/charts/VictimAnalyticsChart";

export default function AnalyticsPage() {
  return (
    <div className="container flex flex-col gap-6 py-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Deep-dive views across trends, geography, and demographics
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <div className="order-2 lg:order-1">
          <Filters />
        </div>

        <div className="order-1 lg:order-2">
          <Tabs defaultValue="trends">
            <TabsList>
              <TabsTrigger value="trends">Trends</TabsTrigger>
              <TabsTrigger value="geography">Geography</TabsTrigger>
              <TabsTrigger value="victims">Victims</TabsTrigger>
            </TabsList>

            <TabsContent value="trends" className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <CrimeTrendChart />
              <CrimeTypeChart />
            </TabsContent>

            <TabsContent value="geography" className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <WardChart />
              <ZoneChart />
              <PoliceStationChart />
            </TabsContent>

            <TabsContent value="victims" className="grid grid-cols-1 gap-4">
              <VictimAnalyticsChart />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
