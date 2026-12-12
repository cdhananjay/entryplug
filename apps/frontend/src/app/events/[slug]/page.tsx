"use client";

import { ArrowLeft, Settings, Ticket as TicketIcon } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckoutDrawer,
  type SelectedTicketLine,
} from "@/components/events/checkout-drawer";
import { EventHeroCard } from "@/components/events/event-hero-card";
import { OrderSummarySidebar } from "@/components/events/order-summary-sidebar";
import { TicketTierList } from "@/components/events/ticket-tier-list";
import { useRole } from "@/components/providers/role-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ApiClientError,
  type Event,
  eventsApi,
  type TicketType,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getTicketAvailability, parseUtcDate } from "@/lib/utils";

function EventDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { setRole } = useRole();
  const rawSlug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const slug = rawSlug?.trim() ?? "";
  const { data: session } = authClient.useSession();

  const [event, setEvent] = useState<Event | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const item = await eventsApi.getBySlug(slug);
      if (!item) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setEvent(item);
      setTicketTypes(item.ticketTypes ?? []);
    } catch (err) {
      if (err instanceof ApiClientError && err.statusCode === 404) {
        setNotFound(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load event");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const reloadTicketTypes = useCallback(async (eventId: string) => {
    try {
      const updated = await eventsApi.get(eventId);
      if (updated) {
        setEvent(updated);
        setTicketTypes(updated.ticketTypes ?? []);
        setQuantities({});
      }
    } catch {
      // ignore silent refresh errors
    }
  }, []);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const selectedLines: SelectedTicketLine[] = useMemo(() => {
    return ticketTypes
      .map((tt) => ({
        ticketType: tt,
        quantity: quantities[tt.id] ?? 0,
      }))
      .filter((item) => item.quantity > 0);
  }, [ticketTypes, quantities]);

  const totalCount = useMemo(
    () => selectedLines.reduce((sum, l) => sum + l.quantity, 0),
    [selectedLines],
  );
  const totalPrice = useMemo(
    () =>
      selectedLines.reduce(
        (sum, l) => sum + Number(l.ticketType.price) * l.quantity,
        0,
      ),
    [selectedLines],
  );

  function updateQuantity(ticketType: TicketType, delta: number) {
    const { remaining } = getTicketAvailability(ticketType);
    setQuantities((prev) => {
      const current = prev[ticketType.id] ?? 0;
      const next = Math.max(0, Math.min(remaining, current + delta));
      return { ...prev, [ticketType.id]: next };
    });
  }

  function handleProceedToCheckout() {
    if (totalCount === 0) return;
    if (!session) {
      router.push(`/login?redirect=${encodeURIComponent(`/events/${slug}`)}`);
      return;
    }
    setCheckoutOpen(true);
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-14">
        <EmptyState
          icon={TicketIcon}
          title="Event not found"
          description="This event may have been removed or the link may be incorrect."
          action={
            <Link href="/events">
              <Button>Browse all events</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-14">
        <ErrorState
          title="Couldn't load event details"
          message={error ?? "Event unavailable."}
          onRetry={loadEvent}
        />
      </div>
    );
  }

  const isEventAdmin = Boolean(
    session?.user?.id && event.adminId === session.user.id,
  );
  const salesEnded =
    (parseUtcDate(event.salesEndDay)?.getTime() ?? Infinity) < Date.now();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-10 pb-36 md:pb-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>

        {isEventAdmin && (
          <Link
            href={`/organizer/events/${event.id}`}
            onClick={() => setRole("organizer")}
          >
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4" />
              Manage in Organizer Studio
            </Button>
          </Link>
        )}
      </div>

      <EventHeroCard event={event} salesEnded={salesEnded} />

      <div className="grid gap-8 lg:grid-cols-3 items-start">
        <TicketTierList
          eventId={event.id}
          ticketTypes={ticketTypes}
          quantities={quantities}
          salesEnded={salesEnded}
          isEventAdmin={isEventAdmin}
          editingTicketId={editingTicketId}
          onEditTicket={setEditingTicketId}
          onUpdateQuantity={updateQuantity}
          onReloadTicketTypes={reloadTicketTypes}
        />

        <OrderSummarySidebar
          selectedLines={selectedLines}
          totalCount={totalCount}
          totalPrice={totalPrice}
          salesEnded={salesEnded}
          isSignedIn={Boolean(session)}
          onCheckout={handleProceedToCheckout}
        />
      </div>

      <CheckoutDrawer
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        event={event}
        lines={selectedLines}
        userEmail={session?.user?.email}
        userName={session?.user?.name}
        onSuccess={() => reloadTicketTypes(event.id)}
      />
    </div>
  );
}

export default function EventPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10">
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <EventDetailContent />
    </Suspense>
  );
}
