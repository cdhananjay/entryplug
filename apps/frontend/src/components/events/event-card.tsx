import { ArrowUpRight, MapPin, Ticket } from "lucide-react";
import Link from "next/link";
import { EventCover } from "@/components/events/event-cover";
import { Badge } from "@/components/ui/badge";
import type { Event } from "@/lib/api";
import { getEventPriceSummary } from "@/lib/event-visuals";
import { formatPrice, parseUtcDate } from "@/lib/utils";

type EventCardProps = {
  event: Event;
};

export function EventCard({ event }: EventCardProps) {
  const { minPrice, totalRemaining, hasTickets } = getEventPriceSummary(event);
  const salesEnded =
    (parseUtcDate(event.salesEndDay)?.getTime() ?? Infinity) < Date.now();
  const isSoldOut = hasTickets && totalRemaining === 0;

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs hover-lift hover:border-primary/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <EventCover event={event} />

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-bold leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-2">
              {event.name}
            </h3>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 mt-1" />
          </div>

          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/85" />
            <span className="truncate">{event.venue}</span>
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/80 pt-3.5">
          <div className="flex items-center gap-1.5">
            {salesEnded ? (
              <Badge variant="secondary">Sales closed</Badge>
            ) : isSoldOut ? (
              <Badge variant="destructive">Sold out</Badge>
            ) : !hasTickets ? (
              <Badge variant="outline">Tiers soon</Badge>
            ) : (
              <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                {minPrice !== null
                  ? `From ${formatPrice(minPrice)}`
                  : "Available"}
              </span>
            )}
          </div>

          {hasTickets && !salesEnded && !isSoldOut && (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-muted-foreground tabular-nums">
              <Ticket className="h-3.5 w-3.5 text-primary" />
              {totalRemaining} left
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
