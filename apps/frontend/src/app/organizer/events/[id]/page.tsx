"use client";

import {
  Calendar,
  DollarSign,
  Edit3,
  ExternalLink,
  MapPin,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { OrganizerShell } from "@/components/layout/organizer-shell";
import { EditEventDialog } from "@/components/organizer/edit-event-dialog";
import { StaffManager } from "@/components/organizer/staff-manager";
import { TicketTypeManager } from "@/components/organizer/ticket-type-manager";
import { useRole } from "@/components/providers/role-provider";
import { useToast } from "@/components/providers/toast-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { type Event, eventsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn, formatCurrencyExact, formatDateTime } from "@/lib/utils";

type ManageTab = "tickets" | "staff";

function ManageSingleEventContent() {
  const params = useParams();
  const router = useRouter();
  const { setRole } = useRole();
  const toast = useToast();
  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const eventId = Array.isArray(params.id) ? params.id[0] : (params.id ?? "");

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ManageTab>("tickets");

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      // Load from adminList to ensure we also get `staff` populated, or fallback to eventsApi.get
      const adminRes = await eventsApi.adminList({ page: 1, offset: 0 });
      const found = (adminRes.data ?? []).find((ev) => ev.id === eventId);
      if (found) {
        setEvent(found);
      } else {
        const direct = await eventsApi.get(eventId);
        setEvent(direct);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    setRole("organizer");
  }, [setRole]);

  useEffect(() => {
    if (isSessionLoading) return;
    if (!session) {
      router.replace(
        `/login?redirect=${encodeURIComponent(`/organizer/events/${eventId}`)}`,
      );
      return;
    }
    loadEvent();
  }, [isSessionLoading, session, router, eventId, loadEvent]);

  const stats = useMemo(() => {
    const types = event?.ticketTypes ?? [];
    let sold = 0;
    let remaining = 0;
    let revenue = 0;
    for (const tt of types) {
      sold += tt.totalSold;
      remaining += Math.max(0, tt.totalAvailable);
      revenue += Number(tt.price) * tt.totalSold;
    }
    return {
      sold,
      remaining,
      revenue,
      staffCount: event?.staff?.length ?? 0,
    };
  }, [event]);

  async function handleDelete() {
    if (!event) return;
    setDeleting(true);
    try {
      await eventsApi.remove(event.id);
      toast.success("Event deleted", `${event.name} was removed.`);
      router.push("/organizer/events");
    } catch (err) {
      toast.error(
        "Delete failed",
        err instanceof Error ? err.message : "Could not delete event",
      );
    } finally {
      setDeleting(false);
    }
  }

  if (isSessionLoading || loading) {
    return (
      <OrganizerShell
        title="Loading event..."
        breadcrumbs={[
          { label: "Overview", href: "/organizer" },
          { label: "My Events", href: "/organizer/events" },
          { label: "Manage" },
        ]}
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            {["stat-1", "stat-2", "stat-3", "stat-4"].map((id) => (
              <Skeleton key={id} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </OrganizerShell>
    );
  }

  if (error) {
    return (
      <OrganizerShell title="Event Workspace">
        <ErrorState
          title="Couldn't load event"
          message={error}
          onRetry={loadEvent}
        />
      </OrganizerShell>
    );
  }

  if (!event) {
    return (
      <OrganizerShell title="Event Not Found">
        <EmptyState
          icon={Ticket}
          title="Event not found"
          description="You may not own this event or it was deleted."
          action={
            <Link href="/organizer/events">
              <Button>Back to My Events</Button>
            </Link>
          }
        />
      </OrganizerShell>
    );
  }

  return (
    <OrganizerShell
      title={event.name}
      description={`${event.venue} · ${formatDateTime(event.dateTime)}`}
      breadcrumbs={[
        { label: "Overview", href: "/organizer" },
        { label: "My Events", href: "/organizer/events" },
        { label: event.name },
      ]}
      actions={
        <>
          <Link href={`/events/${event.slug}`}>
            <Button variant="outline" size="sm">
              <ExternalLink className="h-4 w-4" />
              Public page
            </Button>
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
          >
            <Edit3 className="h-4 w-4" />
            Edit event
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </>
      }
    >
      <div className="space-y-6 pb-20 md:pb-8">
        {/* Event Meta Strip */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
            <p className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Tickets Sold</span>
              <Ticket className="h-4 w-4 text-primary" />
            </p>
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {stats.sold}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {stats.sold + stats.remaining}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
            <p className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Revenue</span>
              <DollarSign className="h-4 w-4 text-success" />
            </p>
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {formatCurrencyExact(stats.revenue)}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
            <p className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Door Staff</span>
              <Users className="h-4 w-4 text-brand-coral" />
            </p>
            <p className="font-display text-2xl font-extrabold tabular-nums">
              {stats.staffCount}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
            <p className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Sales Close</span>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </p>
            <p className="text-sm font-semibold text-foreground">
              {formatDateTime(event.salesEndDay)}
            </p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground truncate">
              <MapPin className="h-3 w-3 shrink-0" />
              {event.venue}
            </p>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div
          role="tablist"
          aria-label="Event management sections"
          className="flex items-center gap-2 border-b border-border pb-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tickets"}
            onClick={() => setActiveTab("tickets")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors",
              activeTab === "tickets"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Ticket className="h-4 w-4" />
            Ticket Tiers ({(event.ticketTypes ?? []).length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "staff"}
            onClick={() => setActiveTab("staff")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors",
              activeTab === "staff"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Users className="h-4 w-4" />
            Door Staff ({stats.staffCount})
          </button>
        </div>

        {activeTab === "tickets" ? (
          <TicketTypeManager
            eventId={event.id}
            ticketTypes={event.ticketTypes ?? []}
            onChanged={loadEvent}
          />
        ) : (
          <StaffManager
            eventId={event.id}
            staff={event.staff ?? []}
            onAdded={loadEvent}
          />
        )}
      </div>

      <EditEventDialog
        event={editOpen ? event : null}
        onClose={() => setEditOpen(false)}
        onSaved={loadEvent}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteOpen(false);
        }}
        title="Delete this event?"
        description={`"${event.name}" will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete event"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </OrganizerShell>
  );
}

export default function ManageSingleEventPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8">
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      }
    >
      <ManageSingleEventContent />
    </Suspense>
  );
}
