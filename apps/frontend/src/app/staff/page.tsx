"use client";

import { Calendar, MapPin, QrCode, RefreshCw, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useRole } from "@/components/providers/role-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { EventGridSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { type Event, eventsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn, formatDateTime, parseUtcDate } from "@/lib/utils";

export default function StaffAssignedEventsPage() {
  const router = useRouter();
  const { setRole } = useRole();
  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAssigned = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.staffList({ page: 1, offset: 0 });
      setEvents(res.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load assigned events",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRole("staff");
  }, [setRole]);

  useEffect(() => {
    if (isSessionLoading) return;
    if (!session) {
      router.replace("/login?redirect=/staff");
      return;
    }
    loadAssigned();
  }, [isSessionLoading, session, router, loadAssigned]);

  if (isSessionLoading || (!session && !error)) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-10">
        <EventGridSkeleton count={3} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 sm:py-10 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Assigned Events
          </h1>
          <p className="text-sm text-muted-foreground">
            Events where you are authorized to validate tickets at the door.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadAssigned}
            disabled={loading}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Refresh
          </Button>
          {events.length > 0 && (
            <Link href="/staff/scan">
              <Button size="sm">
                <QrCode className="h-4 w-4" />
                Open Scanner
              </Button>
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <EventGridSkeleton count={3} />
      ) : error ? (
        <ErrorState
          title="Couldn't load assigned events"
          message={error}
          onRetry={loadAssigned}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No assigned events yet"
          description="Share your User ID (found in the top-right account menu) with an event organizer so they can add you to their door team."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((ev) => {
            const upcoming =
              (parseUtcDate(ev.dateTime)?.getTime() ?? 0) >= Date.now();
            return (
              <article
                key={ev.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={upcoming ? "success" : "secondary"}>
                      {upcoming ? "Door Active" : "Past Event"}
                    </Badge>
                  </div>
                  <h2 className="font-display text-xl font-bold">{ev.name}</h2>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>{formatDateTime(ev.dateTime)}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{ev.venue}</span>
                    </p>
                  </div>
                </div>

                <Link href={`/staff/scan?eventId=${ev.id}`}>
                  <Button size="lg" className="w-full">
                    <QrCode className="h-4 w-4" />
                    Scan Tickets for This Event
                  </Button>
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
