"use client";

import { MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EventCategory } from "@/lib/event-visuals";
import { cn } from "@/lib/utils";

export type DateFilter = "all" | "today" | "week" | "month";
export type PriceFilter = "all" | "free" | "under25" | "25to100" | "over100";
export type SortOption = "soonest" | "price_asc" | "price_desc" | "name";

const CATEGORIES: Array<"all" | EventCategory> = [
  "all",
  "Music & Nightlife",
  "Tech & Conferences",
  "Workshops",
  "Arts & Culture",
  "Sports & Wellness",
  "Community",
];

type EventFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  location: string;
  onLocationChange: (value: string) => void;
  category: "all" | EventCategory;
  onCategoryChange: (value: "all" | EventCategory) => void;
  dateFilter: DateFilter;
  onDateFilterChange: (value: DateFilter) => void;
  priceFilter: PriceFilter;
  onPriceFilterChange: (value: PriceFilter) => void;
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
  category,
  onCategoryChange,
  dateFilter,
  onDateFilterChange,
  priceFilter,
  onPriceFilterChange,
  sortBy,
  onSortByChange,
  onReset,
  hasActiveFilters,
}: EventFiltersProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
      <div className="grid gap-3 md:grid-cols-12">
        {/* Search */}
        <div className="relative md:col-span-4">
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

        {/* Location */}
        <div className="relative md:col-span-3">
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

        {/* Date */}
        <div className="md:col-span-2">
          <select
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value as DateFilter)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">Any date</option>
            <option value="today">Today</option>
            <option value="week">Next 7 days</option>
            <option value="month">Next 30 days</option>
          </select>
        </div>

        {/* Price */}
        <div className="md:col-span-2">
          <select
            aria-label="Filter by price"
            value={priceFilter}
            onChange={(e) => onPriceFilterChange(e.target.value as PriceFilter)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">Any price</option>
            <option value="free">Free</option>
            <option value="under25">Under $25</option>
            <option value="25to100">$25 – $100</option>
            <option value="over100">$100+</option>
          </select>
        </div>

        {/* Sort */}
        <div className="md:col-span-1">
          <div className="relative">
            <select
              aria-label="Sort events"
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as SortOption)}
              className="h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="soonest">Soonest</option>
              <option value="price_asc">Price ↑</option>
              <option value="price_desc">Price ↓</option>
              <option value="name">A – Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <fieldset
          className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-0 p-0 m-0"
          aria-label="Event categories"
        >
          <span className="inline-flex items-center gap-1 pr-1 text-xs font-medium text-muted-foreground shrink-0">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Category:
          </span>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80",
                )}
              >
                {cat === "all" ? "All events" : cat}
              </button>
            );
          })}
        </fieldset>

        {hasActiveFilters && (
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
        )}
      </div>
    </div>
  );
}
