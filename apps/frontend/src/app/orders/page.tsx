"use client";

import { ArrowRight, Calendar, MapPin, Receipt, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { TicketGridSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { type Event, eventsApi, type Ticket, ticketsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  cn,
  formatCurrencyExact,
  formatDateTime,
  parseUtcDate,
} from "@/lib/utils";

type OrderGroup = {
  key: string;
  eventId: string | null;
  purchasedAt: string;
  tickets: Ticket[];
  totalAmount: number;
};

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

      const uniqueIds = Array.from(
        new Set(
          owned
            .map((t) => t.type?.eventId)
            .filter((id): id is string => Boolean(id)),
        ),
      );
      if (uniqueIds.length > 0) {
        const results = await Promise.allSettled(
          uniqueIds.map((id) => eventsApi.get(id)),
        );
        const map: Record<string, Event> = {};
        for (const r of results) {
          if (r.status === "fulfilled" && r.value) {
            map[r.value.id] = r.value;
          }
        }
        setEventsById(map);
      }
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

  const orderGroups: OrderGroup[] = useMemo(() => {
    const sorted = [...tickets].sort((a, b) => {
      const ta = parseUtcDate(a.createdAt)?.getTime() ?? 0;
      const tb = parseUtcDate(b.createdAt)?.getTime() ?? 0;
      return tb - ta;
    });

    const groups: OrderGroup[] = [];
    for (const t of sorted) {
      const eventId = t.type?.eventId ?? null;
      const ts = parseUtcDate(t.createdAt)?.getTime() ?? 0;
      const price = Number(t.type?.price ?? 0);

      const existing = groups.find((g) => {
        if (g.eventId !== eventId) return false;
        const gTs = parseUtcDate(g.purchasedAt)?.getTime() ?? 0;
        return Math.abs(gTs - ts) < 90_000;
      });

      if (existing) {
        existing.tickets.push(t);
        existing.totalAmount += Number.isFinite(price) ? price : 0;
      } else {
        groups.push({
          key: t.id,
          eventId,
          purchasedAt: t.createdAt,
          tickets: [t],
          totalAmount: Number.isFinite(price) ? price : 0,
        });
      }
    }
    return groups;
  }, [tickets]);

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
          {orderGroups.map((group) => {
            const event = group.eventId ? eventsById[group.eventId] : undefined;
            const usedCount = group.tickets.filter((t) => t.isUsed).length;

            return (
              <div
                key={group.key}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="success">Confirmed</Badge>
                      <span className="text-xs text-muted-foreground">
                        Ordered {formatDateTime(group.purchasedAt)}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold">
                      {event ? (
                        <Link
                          href={`/events/${event.slug}`}
                          className="hover:text-primary transition-colors"
                        >
                          {event.name}
                        </Link>
                      ) : (
                        "Event Order"
                      )}
                    </h2>
                    {event && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(event.dateTime)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {event.venue}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-muted-foreground">Order Total</p>
                    <p className="font-display text-2xl font-extrabold tabular-nums">
                      {formatCurrencyExact(group.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {group.tickets.map((t) => (
                      <span
                        key={t.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium"
                      >
                        <span>{t.type?.name ?? "Pass"}</span>
                        <code className="font-mono text-muted-foreground">
                          #{t.code}
                        </code>
                      </span>
                    ))}
                    {usedCount > 0 && (
                      <span className="text-xs text-muted-foreground">
                        · {usedCount} checked in
                      </span>
                    )}
                  </div>

                  <Link href="/tickets">
                    <Button variant="outline" size="sm">
                      View QR passes
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
