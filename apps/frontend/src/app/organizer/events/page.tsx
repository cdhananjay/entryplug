"use client";

import {
  CalendarPlus,
  Edit3,
  ExternalLink,
  MapPin,
  Search,
  Settings,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { OrganizerShell } from "@/components/layout/organizer-shell";
import { EditEventDialog } from "@/components/organizer/edit-event-dialog";
import { useRole } from "@/components/providers/role-provider";
import { useToast } from "@/components/providers/toast-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { type Event, eventsApi, type Pagination } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getEventPriceSummary } from "@/lib/event-visuals";
import { formatDateTime, parseUtcDate } from "@/lib/utils";

export default function OrganizerEventsPage() {
  const router = useRouter();
  const { setRole } = useRole();
  const toast = useToast();
  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const [events, setEvents] = useState<Event[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<Event | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.adminList({ page, offset: 0 });
      setEvents(res.data ?? []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    setRole("organizer");
  }, [setRole]);

  useEffect(() => {
    if (isSessionLoading) return;
    if (!session) {
      router.replace("/login?redirect=/organizer/events");
      return;
    }
    loadEvents();
  }, [isSessionLoading, session, router, loadEvents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.name.toLowerCase().includes(q) || ev.venue.toLowerCase().includes(q),
    );
  }, [events, search]);

  async function confirmDelete() {
    if (!deletingEvent) return;
    setDeleting(true);
    try {
      await eventsApi.remove(deletingEvent.id);
      toast.success("Event deleted", `${deletingEvent.name} was removed.`);
      setDeletingEvent(null);
      if (events.length <= 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        await loadEvents();
      }
    } catch (err) {
      toast.error(
        "Delete failed",
        err instanceof Error ? err.message : "Could not delete event",
      );
    } finally {
      setDeleting(false);
    }
  }

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  return (
    <OrganizerShell
      title="My Events"
      description="Manage pricing tiers, door staff, and details for all events you organize."
      breadcrumbs={[
        { label: "Overview", href: "/organizer" },
        { label: "My Events" },
      ]}
      actions={
        <Link href="/organizer/events/new">
          <Button>
            <CalendarPlus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      }
    >
      <div className="space-y-5 pb-20 md:pb-6">
        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter your events..."
            aria-label="Filter your events"
            className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {["ev-1", "ev-2", "ev-3", "ev-4"].map((id) => (
              <Skeleton key={id} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            title="Couldn't load your events"
            message={error}
            onRetry={loadEvents}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title={search ? "No matching events" : "No events yet"}
            description={
              search
                ? "Try a different search term."
                : "Create your first event to define ticket tiers and invite door staff."
            }
            action={
              !search && (
                <Link href="/organizer/events/new">
                  <Button>Create Event</Button>
                </Link>
              )
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((ev) => {
              const summary = getEventPriceSummary(ev);
              const isUpcoming =
                (parseUtcDate(ev.dateTime)?.getTime() ?? 0) >= Date.now();
              const staffCount = ev.staff?.length ?? 0;

              return (
                <article
                  key={ev.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={isUpcoming ? "success" : "secondary"}>
                        {isUpcoming ? "Upcoming" : "Past"}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(ev.dateTime)}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-bold text-foreground">
                      <Link
                        href={`/organizer/events/${ev.id}`}
                        className="hover:text-primary transition-colors"
                      >
                        {ev.name}
                      </Link>
                    </h3>

                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{ev.venue}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground tabular-nums">
                      <span>
                        <strong className="text-foreground">
                          {summary.totalSold}
                        </strong>{" "}
                        / {summary.totalCapacity} sold
                      </span>
                      <span>·</span>
                      <span>{(ev.ticketTypes ?? []).length} tier(s)</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {staffCount} staff
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5">
                    <Link href={`/organizer/events/${ev.id}`}>
                      <Button size="sm">
                        <Settings className="h-3.5 w-3.5" />
                        Manage
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingEvent(ev)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Link href={`/events/${ev.slug}`}>
                      <Button variant="ghost" size="sm">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Public
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="ml-auto text-destructive hover:bg-destructive/10"
                      aria-label={`Delete ${ev.name}`}
                      onClick={() => setDeletingEvent(ev)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && pagination && (pagination.totalPages > 1 || page > 1) && (
          <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-5">
            <p className="text-sm text-muted-foreground tabular-nums">
              Page {pagination.page} of {totalPages} · {pagination.totalItems}{" "}
              total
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

      <EditEventDialog
        event={editingEvent}
        onClose={() => setEditingEvent(null)}
        onSaved={loadEvents}
      />

      <ConfirmDialog
        open={Boolean(deletingEvent)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingEvent(null);
        }}
        title="Delete this event?"
        description={`"${deletingEvent?.name ?? ""}" and its schedule will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete event"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </OrganizerShell>
  );
}
