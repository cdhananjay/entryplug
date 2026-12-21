"use client";

import { MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type SortOption = "" | "asc" | "desc";

type EventFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  location: string;
  onLocationChange: (value: string) => void;
  sortBy: SortOption;
  onSortByChange: (value: SortOption) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
};

export function EventFilters({
  search,
  onSearchChange,
  location,
  onLocationChange,
  sortBy,
  onSortByChange,
  onReset,
  hasActiveFilters,
}: EventFiltersProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
      <div className="grid gap-3 md:grid-cols-12">
        {/* Name */}
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search events by name..."
            aria-label="Search events by name"
            className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {/* Venue */}
        <div className="relative md:col-span-5">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="Filter by venue or city..."
            aria-label="Filter by venue or city"
            className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {/* Sort by date */}
        <div className="md:col-span-2">
          <select
            aria-label="Order by"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as SortOption)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Order by</option>
            <option value="asc">Date ↑</option>
            <option value="desc">Date ↓</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 text-xs text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}
