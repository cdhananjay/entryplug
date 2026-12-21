"use client";

import { Compass, RefreshCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { EventCard } from "@/components/events/event-card";
import {
  EventFilters,
  type SortOption,
} from "@/components/events/event-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { EventGridSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { type Event, eventsApi, type Pagination } from "@/lib/api";

function EventsDiscoveryContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [events, setEvents] = useState<Event[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [location, setLocation] = useState("");
  const [debouncedLocation, setDebouncedLocation] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("");

  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    setSearch(q);
    setDebouncedSearch(q);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedLocation(location.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [location]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.list({
        page,
        offset: 0,
        name: debouncedSearch || undefined,
        venue: debouncedLocation || undefined,
        byDate: sortBy || undefined,
      });
      setEvents(res.data ?? []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, debouncedLocation, sortBy]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const hasActiveFilters = Boolean(
    search.trim() || location.trim() || sortBy !== "",
  );

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleLocationChange(value: string) {
    setLocation(value);
    setPage(1);
  }

  function handleSortByChange(value: SortOption) {
    setSortBy(value);
    setPage(1);
  }

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setLocation("");
    setDebouncedLocation("");
    setSortBy("");
    setPage(1);
  }

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Discover Events
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Browse live experiences, compare ticket tiers, and get your QR pass
            instantly.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadEvents}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <EventFilters
        search={search}
        onSearchChange={handleSearchChange}
        location={location}
        onLocationChange={handleLocationChange}
        sortBy={sortBy}
        onSortByChange={handleSortByChange}
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {loading ? (
        <EventGridSkeleton count={6} />
      ) : error ? (
        <ErrorState
          title="Couldn't load events"
          message={error}
          onRetry={loadEvents}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={
            hasActiveFilters
              ? "No events match those filters"
              : "No events found"
          }
          description={
            hasActiveFilters
              ? "Try broadening your event name or venue search."
              : "Check back soon for newly published events."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset all filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground">
            <span>
              Showing{" "}
              <strong className="font-semibold text-foreground">
                {events.length}
              </strong>{" "}
              {events.length === 1 ? "event" : "events"}
              {pagination ? ` of ${pagination.totalItems} total` : ""}
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        </>
      )}

      {!loading && !error && (totalPages > 1 || page > 1) && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-6">
          <p className="text-sm text-muted-foreground tabular-nums">
            Page {pagination?.page ?? page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function EventsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-10">
          <EventGridSkeleton count={6} />
        </div>
      }
    >
      <EventsDiscoveryContent />
    </Suspense>
  );
}
