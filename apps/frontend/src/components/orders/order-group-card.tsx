import { ArrowRight, Calendar, MapPin } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Event, Ticket } from "@/lib/api";
import { formatCurrencyExact, formatDateTime, parseUtcDate } from "@/lib/utils";

export type OrderGroup = {
  key: string;
  eventId: string | null;
  purchasedAt: string;
  tickets: Ticket[];
  totalAmount: number;
};

export function groupTicketsIntoOrders(tickets: Ticket[]): OrderGroup[] {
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
}

export function OrderGroupCard({
  group,
  event,
}: {
  group: OrderGroup;
  event?: Event;
}) {
  const usedCount = group.tickets.filter((t) => t.isUsed).length;

  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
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
              <code className="font-mono text-muted-foreground">#{t.code}</code>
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
}
