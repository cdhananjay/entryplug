import type {
  DateFilter,
  PriceFilter,
  SortOption,
} from "@/components/events/event-filters";
import type { Event } from "@/lib/api";
import {
  type EventCategory,
  getEventPriceSummary,
  inferEventCategory,
} from "@/lib/event-visuals";
import { parseUtcDate } from "@/lib/utils";

type FilterCriteria = {
  search: string;
  location: string;
  category: "all" | EventCategory;
  dateFilter: DateFilter;
  priceFilter: PriceFilter;
  sortBy: SortOption;
};

export function filterAndSortEvents(
  events: Event[],
  {
    search,
    location,
    category,
    dateFilter,
    priceFilter,
    sortBy,
  }: FilterCriteria,
): Event[] {
  const q = search.trim().toLowerCase();
  const loc = location.trim().toLowerCase();
  const now = new Date();

  const list = events.filter((ev) => {
    if (q) {
      const matchesQuery =
        ev.name.toLowerCase().includes(q) || ev.venue.toLowerCase().includes(q);
      if (!matchesQuery) return false;
    }

    if (loc && !ev.venue.toLowerCase().includes(loc)) {
      return false;
    }

    if (category !== "all" && inferEventCategory(ev) !== category) {
      return false;
    }

    if (dateFilter !== "all") {
      const dt = parseUtcDate(ev.dateTime);
      if (!dt) return false;
      const diffDays = (dt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      if (dateFilter === "today") {
        const sameDay =
          dt.getFullYear() === now.getFullYear() &&
          dt.getMonth() === now.getMonth() &&
          dt.getDate() === now.getDate();
        if (!sameDay) return false;
      } else if (dateFilter === "week") {
        if (diffDays < -0.5 || diffDays > 7) return false;
      } else if (dateFilter === "month") {
        if (diffDays < -0.5 || diffDays > 30) return false;
      }
    }

    if (priceFilter !== "all") {
      const { minPrice } = getEventPriceSummary(ev);
      if (minPrice === null) return false;
      if (priceFilter === "free" && minPrice !== 0) return false;
      if (priceFilter === "under25" && (minPrice <= 0 || minPrice >= 25)) {
        return false;
      }
      if (priceFilter === "25to100" && (minPrice < 25 || minPrice > 100)) {
        return false;
      }
      if (priceFilter === "over100" && minPrice <= 100) return false;
    }

    return true;
  });

  return [...list].sort((a, b) => {
    if (sortBy === "name") {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === "price_asc" || sortBy === "price_desc") {
      const pa = getEventPriceSummary(a).minPrice ?? Number.MAX_SAFE_INTEGER;
      const pb = getEventPriceSummary(b).minPrice ?? Number.MAX_SAFE_INTEGER;
      return sortBy === "price_asc" ? pa - pb : pb - pa;
    }
    const ta = parseUtcDate(a.dateTime)?.getTime() ?? 0;
    const tb = parseUtcDate(b.dateTime)?.getTime() ?? 0;
    return ta - tb;
  });
}
