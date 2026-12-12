"use client";

import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  DollarSign,
  ExternalLink,
  MapPin,
  Settings,
  Ticket,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { OrganizerShell } from "@/components/layout/organizer-shell";
import { useRole } from "@/components/providers/role-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type Event, eventsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getEventPriceSummary } from "@/lib/event-visuals";
import { formatCurrencyExact, formatDateTime, parseUtcDate } from "@/lib/utils";

export default function OrganizerOverviewPage() {
  const router = useRouter();
  const { setRole } = useRole();
  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const [events, setEvents] = useState<Event[]>([]);
  const [totalEventsCount, setTotalEventsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.adminList({ page: 1, offset: 0 });
      setEvents(res.data ?? []);
      setTotalEventsCount(res.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load organizer data",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRole("organizer");
  }, [setRole]);

  useEffect(() => {
    if (isSessionLoading) return;
    if (!session) {
      router.replace("/login?redirect=/organizer");
      return;
    }
    loadOverview();
  }, [isSessionLoading, session, router, loadOverview]);

  const metrics = useMemo(() => {
    let totalSold = 0;
    let totalRevenue = 0;
    const uniqueStaff = new Set<string>();

    for (const ev of events) {
      for (const tt of ev.ticketTypes ?? []) {
        totalSold += tt.totalSold;
        totalRevenue += Number(tt.price) * tt.totalSold;
      }
      for (const st of ev.staff ?? []) {
        uniqueStaff.add(st.id);
      }
    }

    return {
      totalEvents: totalEventsCount || events.length,
      totalSold,
      totalRevenue,
      staffCount: uniqueStaff.size,
    };
  }, [events, totalEventsCount]);

  if (isSessionLoading || (!session && !error)) {
    return (
      <OrganizerShell title="Organizer Dashboard">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["kpi-1", "kpi-2", "kpi-3", "kpi-4"].map((id) => (
            <Skeleton key={id} className="h-28 rounded-2xl" />
          ))}
        </div>
      </OrganizerShell>
    );
  }

  return (
    <OrganizerShell
      title="Organizer Dashboard"
      description="Monitor ticket sales, launch new experiences, and manage door teams."
      breadcrumbs={[{ label: "Overview" }]}
      actions={
        <Link href="/organizer/events/new">
          <Button>
            <CalendarPlus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      }
    >
      {error ? (
        <ErrorState
          title="Couldn't load dashboard"
          message={error}
          onRetry={loadOverview}
        />
      ) : (
        <div className="space-y-8 pb-20 md:pb-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Published Events</span>
                <Calendar className="h-4 w-4 text-primary" />
              </div>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="font-display text-3xl font-extrabold tabular-nums">
                  {metrics.totalEvents}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Tickets Sold</span>
                <Ticket className="h-4 w-4 text-success" />
              </div>
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <p className="font-display text-3xl font-extrabold tabular-nums">
                  {metrics.totalSold}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Gross Ticket Sales</span>
                <DollarSign className="h-4 w-4 text-brand-coral" />
              </div>
              {loading ? (
                <Skeleton className="h-8 w-28" />
              ) : (
                <p className="font-display text-3xl font-extrabold tabular-nums">
                  {formatCurrencyExact(metrics.totalRevenue)}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Assigned Staff</span>
                <Users className="h-4 w-4 text-primary" />
              </div>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="font-display text-3xl font-extrabold tabular-nums">
                  {metrics.staffCount}
                </p>
              )}
            </div>
          </div>

          {/* Events List */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Your Events</h2>
              <Link
                href="/organizer/events"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Manage all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {["ev-1", "ev-2", "ev-3"].map((id) => (
                  <Skeleton key={id} className="h-24 rounded-2xl" />
                ))}
              </div>
            ) : events.length === 0 ? (
              <EmptyState
                icon={CalendarPlus}
                title="No events created yet"
                description="Use our guided 4-step wizard to publish your first event and start selling tickets."
                action={
                  <Link href="/organizer/events/new">
                    <Button>Create your first event</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {events.slice(0, 5).map((ev) => {
                  const summary = getEventPriceSummary(ev);
                  const isUpcoming =
                    (parseUtcDate(ev.dateTime)?.getTime() ?? 0) >= Date.now();
                  return (
                    <div
                      key={ev.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/35"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={isUpcoming ? "success" : "secondary"}>
                            {isUpcoming ? "Upcoming" : "Past"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(ev.dateTime)}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold truncate">
                          {ev.name}
                        </h3>
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {summary.totalSold} / {summary.totalCapacity} sold
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link href={`/events/${ev.slug}`}>
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="h-3.5 w-3.5" />
                            Public page
                          </Button>
                        </Link>
                        <Link href={`/organizer/events/${ev.id}`}>
                          <Button variant="outline" size="sm">
                            <Settings className="h-3.5 w-3.5" />
                            Manage
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </OrganizerShell>
  );
}
