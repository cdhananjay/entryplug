import { MapPin } from "lucide-react";
import Link from "next/link";
import { EventCover } from "@/components/events/event-cover";
import { Badge } from "@/components/ui/badge";
import type { Event } from "@/lib/api";
import { getEventPriceSummary } from "@/lib/event-visuals";
import { formatDateTime, formatPrice, parseUtcDate } from "@/lib/utils";

export function LeadEventBanner({ event }: { event: Event }) {
  const { minPrice, totalRemaining, hasTickets } = getEventPriceSummary(event);
  const salesEnded =
    (parseUtcDate(event.salesEndDay)?.getTime() ?? Infinity) < Date.now();
  const isSoldOut = hasTickets && totalRemaining === 0;

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group grid overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs hover-lift hover:border-primary/50 md:grid-cols-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="md:col-span-5">
        <EventCover event={event} className="h-56 md:h-full min-h-[220px]" />
      </div>
      <div className="flex flex-col justify-between gap-5 p-6 sm:p-7 md:col-span-7">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-primary">
              Featured upcoming event
            </span>
            {salesEnded ? (
              <Badge variant="secondary">Sales closed</Badge>
            ) : isSoldOut ? (
              <Badge variant="destructive">Sold out</Badge>
            ) : hasTickets ? (
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {totalRemaining} passes left
              </span>
            ) : null}
          </div>

          <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-foreground group-hover:text-primary transition-colors">
            {event.name}
          </h3>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-primary" />
              {event.venue}
            </span>
            <span className="font-mono text-xs tabular-nums">
              {formatDateTime(event.dateTime)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/80 pt-4">
          <div>
            {!hasTickets ? (
              <span className="text-sm text-muted-foreground">
                Ticket tiers announced soon
              </span>
            ) : minPrice !== null ? (
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-muted-foreground">
                  Passes from
                </span>
                <span className="font-mono text-xl font-semibold text-foreground tabular-nums">
                  {formatPrice(minPrice)}
                </span>
              </div>
            ) : null}
          </div>
          <span className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
            Inspect passes
          </span>
        </div>
      </div>
    </Link>
  );
}
