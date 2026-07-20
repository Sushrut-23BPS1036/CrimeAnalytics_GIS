"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useFilterOptions } from "@/hooks/useCrimeData";
import { useFilterStore } from "@/store/useFilterStore";
import { RotateCcw } from "lucide-react";

function FilterGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: (string | number)[];
  selected: (string | number)[];
  onToggle: (v: any) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className="flex max-h-40 flex-col gap-2 overflow-y-auto pr-1">
        {options.map((opt) => (
          <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={selected.includes(opt)} onCheckedChange={() => onToggle(opt)} />
            <span className="text-foreground">{opt}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function Filters() {
  const { data: options, isLoading } = useFilterOptions();
  const {
    filters,
    toggleYear,
    toggleHead,
    toggleZone,
    toggleSex,
    resetFilters,
  } = useFilterStore();

  return (
    <Card className="sticky top-20">
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle>Filters</CardTitle>
        <Button variant="ghost" size="sm" onClick={resetFilters} className="h-7 gap-1 px-2 text-xs">
          <RotateCcw className="h-3 w-3" /> Reset
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isLoading || !options ? (
          <p className="text-xs text-muted-foreground">Loading filters…</p>
        ) : (
          <>
            <FilterGroup
              title="Year"
              options={options.years}
              selected={filters.years}
              onToggle={toggleYear}
            />
            <Separator />
            <FilterGroup
              title="Crime Category"
              options={options.heads}
              selected={filters.heads}
              onToggle={toggleHead}
            />
            <Separator />
            <FilterGroup
              title="Zone"
              options={options.zones}
              selected={filters.zones}
              onToggle={toggleZone}
            />
            <Separator />
            <FilterGroup
              title="Victim Sex"
              options={options.sexes}
              selected={filters.sexes}
              onToggle={toggleSex}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
