"use client";

import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  MapPin,
  Minus,
  Plus,
  Settings,
  ShieldCheck,
  Ticket as TicketIcon,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckoutDrawer,
  type SelectedTicketLine,
} from "@/components/events/checkout-drawer";
import { EventCover } from "@/components/events/event-cover";
import { EditTicketTypeForm } from "@/components/organizer/edit-ticket-type-form";
import { useRole } from "@/components/providers/role-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ApiClientError,
  type Event,
  eventsApi,
  type TicketType,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  cn,
  formatCurrencyExact,
  formatDateTime,
  formatEventDateParts,
  formatPrice,
  getTicketAvailability,
  parseUtcDate,
} from "@/lib/utils";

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
        <Skeleton className="h-64 w-full rounded-3xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-56 w-full rounded-2xl" />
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
  const dateParts = formatEventDateParts(event.dateTime);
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

      {/* Hero Card */}
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <EventCover
          event={event}
          className="h-52 sm:h-64"
          showDateBadge={false}
        />

        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {salesEnded ? (
              <Badge variant="secondary">Ticket sales closed</Badge>
            ) : (
              <Badge variant="success">Tickets available</Badge>
            )}
            <Badge variant="outline">Instant QR Pass</Badge>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {event.name}
          </h1>

          <div className="grid gap-4 sm:grid-cols-3 pt-1">
            <div className="flex items-start gap-3 rounded-2xl bg-muted/45 p-3.5">
              <Calendar className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Date & Time
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {dateParts.fullDate}
                </p>
                <p className="text-xs text-muted-foreground">
                  {dateParts.time}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-muted/45 p-3.5">
              <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Venue
                </p>
                <p className="text-sm font-semibold text-foreground break-words">
                  {event.venue}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-muted/45 p-3.5">
              <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Sales Close
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {formatDateTime(event.salesEndDay)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Ticket Selection + Sticky Checkout Summary */}
      <div className="grid gap-8 lg:grid-cols-3 items-start">
        <section
          aria-labelledby="ticket-types-heading"
          className="lg:col-span-2 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="ticket-types-heading"
                className="font-display text-xl sm:text-2xl font-bold"
              >
                Select Tickets
              </h2>
              <p className="text-sm text-muted-foreground">
                Choose your tier and quantity below.
              </p>
            </div>
          </div>

          {ticketTypes.length === 0 ? (
            <EmptyState
              icon={TicketIcon}
              title="No ticket tiers yet"
              description={
                isEventAdmin
                  ? "Add ticket tiers in the Organizer Studio so attendees can start booking."
                  : "The organizer hasn't released ticket tiers for this event yet."
              }
              action={
                isEventAdmin ? (
                  <Link href={`/organizer/events/${event.id}`}>
                    <Button size="sm">Add ticket tiers</Button>
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-3">
              {ticketTypes.map((tt) => {
                const { remaining, total } = getTicketAvailability(tt);
                const qty = quantities[tt.id] ?? 0;
                const soldOut = remaining <= 0;
                const disabled = soldOut || salesEnded;

                return (
                  <div
                    key={tt.id}
                    className={cn(
                      "rounded-2xl border bg-card p-5 transition-all",
                      qty > 0
                        ? "border-primary ring-1 ring-primary/30 shadow-sm"
                        : "border-border",
                    )}
                  >
                    {isEventAdmin && editingTicketId === tt.id ? (
                      <EditTicketTypeForm
                        ticketType={tt}
                        onSaved={async () => {
                          setEditingTicketId(null);
                          await reloadTicketTypes(event.id);
                        }}
                        onCancel={() => setEditingTicketId(null)}
                      />
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-lg font-bold text-foreground">
                              {tt.name}
                            </h3>
                            {soldOut ? (
                              <Badge variant="destructive">Sold out</Badge>
                            ) : remaining <= 10 ? (
                              <Badge variant="warning">
                                Only {remaining} left
                              </Badge>
                            ) : (
                              <Badge variant="outline">
                                {remaining} / {total} available
                              </Badge>
                            )}
                          </div>
                          <p className="font-display text-xl font-extrabold text-primary tabular-nums">
                            {formatPrice(tt.price)}
                          </p>
                          {isEventAdmin && (
                            <p className="text-xs text-muted-foreground">
                              {tt.totalSold} sold so far
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          {isEventAdmin && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingTicketId(tt.id)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                          )}

                          <fieldset
                            className="inline-flex items-center rounded-xl border border-border bg-muted/40 p-1"
                            aria-label={`Quantity for ${tt.name}`}
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={disabled || qty <= 0}
                              onClick={() => updateQuantity(tt, -1)}
                              aria-label={`Decrease ${tt.name} quantity`}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-9 text-center font-display text-sm font-bold tabular-nums">
                              {qty}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={disabled || qty >= remaining}
                              onClick={() => updateQuantity(tt, 1)}
                              aria-label={`Increase ${tt.name} quantity`}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </fieldset>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Desktop Sticky Order Summary */}
        <aside className="hidden lg:block sticky top-24 rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold">Order Summary</h3>
            <p className="text-xs text-muted-foreground">
              {totalCount === 0
                ? "Select at least one ticket to continue."
                : `${totalCount} ${totalCount === 1 ? "pass" : "passes"} selected`}
            </p>
          </div>

          {selectedLines.length > 0 ? (
            <div className="space-y-2.5 border-y border-border py-4 text-sm">
              {selectedLines.map(({ ticketType, quantity }) => (
                <div
                  key={ticketType.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="text-muted-foreground truncate">
                    {quantity} × {ticketType.name}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrencyExact(Number(ticketType.price) * quantity)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t border-border/60 font-display text-base font-bold">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatCurrencyExact(totalPrice)}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
              No tickets selected yet
            </div>
          )}

          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={totalCount === 0 || salesEnded}
            onClick={handleProceedToCheckout}
          >
            {salesEnded
              ? "Sales Closed"
              : !session && totalCount > 0
                ? "Sign in to Checkout"
                : totalCount === 0
                  ? "Select Tickets"
                  : `Checkout · ${formatCurrencyExact(totalPrice)}`}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-success" />
            Instant digital QR pass upon confirmation
          </p>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      <div className="fixed inset-x-0 bottom-16 md:bottom-0 z-30 lg:hidden border-t border-border bg-background/95 backdrop-blur-md px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">
              {totalCount === 0
                ? "Select tickets above"
                : `${totalCount} ${totalCount === 1 ? "ticket" : "tickets"}`}
            </p>
            <p className="font-display text-lg font-bold tabular-nums">
              {totalCount === 0 ? "$0.00" : formatCurrencyExact(totalPrice)}
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            disabled={totalCount === 0 || salesEnded}
            onClick={handleProceedToCheckout}
          >
            {salesEnded
              ? "Sales Closed"
              : !session && totalCount > 0
                ? "Sign in to Buy"
                : "Checkout"}
          </Button>
        </div>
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
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      }
    >
      <EventDetailContent />
    </Suspense>
  );
}
