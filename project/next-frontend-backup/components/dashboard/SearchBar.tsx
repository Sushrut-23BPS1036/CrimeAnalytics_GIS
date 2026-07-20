"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useFilterOptions } from "@/hooks/useCrimeData";
import { useFilterStore } from "@/store/useFilterStore";

export function SearchBar() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { data: options } = useFilterOptions();
  const toggleZone = useFilterStore((s) => s.toggleZone);

  const matches = useMemo(() => {
    if (!options || query.trim().length < 1) return [];
    const q = query.toLowerCase();
    return options.zones.filter((z) => z.toLowerCase().includes(q)).slice(0, 8);
  }, [options, query]);

  return (
    <div className="relative w-full max-w-sm">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search a zone…"
        className="h-9 w-full rounded-lg border border-border bg-muted/40 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50 focus:bg-background"
      />
      {open && matches.length > 0 && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-card shadow-panel">
          {matches.map((zone) => (
            <button
              key={zone}
              onMouseDown={() => {
                toggleZone(zone);
                setQuery("");
              }}
              className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
            >
              {zone}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
