"use client";

import { Receipt, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  groupTicketsIntoOrders,
  OrderGroupCard,
} from "@/components/orders/order-group-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { TicketGridSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { type Event, type Ticket, ticketsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { resolveEventsForTickets } from "@/lib/tickets-helpers";
import { cn } from "@/lib/utils";

export default function OrdersPage() {
  const router = useRouter();
  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [eventsById, setEventsById] = useState<Record<string, Event>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ticketsApi.listMine({ page: 1, offset: 0 });
      const owned = res.data ?? [];
      setTickets(owned);
      setEventsById(await resolveEventsForTickets(owned));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSessionLoading) return;
    if (!session) {
      router.replace("/login?redirect=/orders");
      return;
    }
    loadOrders();
  }, [isSessionLoading, session, router, loadOrders]);

  const orderGroups = useMemo(() => groupTicketsIntoOrders(tickets), [tickets]);

  if (isSessionLoading || (!session && !error)) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-10">
        <TicketGridSkeleton count={3} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-8 sm:py-10 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Order History
          </h1>
          <p className="text-sm text-muted-foreground">
            Receipts and pass summaries for your ticket purchases.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadOrders}
          disabled={loading}
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {loading ? (
        <TicketGridSkeleton count={3} />
      ) : error ? (
        <ErrorState
          title="Couldn't load orders"
          message={error}
          onRetry={loadOrders}
        />
      ) : orderGroups.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No orders yet"
          description="Your ticket purchase receipts will appear here once you book an event."
          action={
            <Link href="/events">
              <Button>Browse events</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orderGroups.map((group) => (
            <OrderGroupCard
              key={group.key}
              group={group}
              event={group.eventId ? eventsById[group.eventId] : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
