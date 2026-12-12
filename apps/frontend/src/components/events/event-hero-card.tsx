import { Calendar, Clock, MapPin } from "lucide-react";
import { EventCover } from "@/components/events/event-cover";
import { Badge } from "@/components/ui/badge";
import type { Event } from "@/lib/api";
import { formatDateTime, formatEventDateParts } from "@/lib/utils";

type EventHeroCardProps = {
  event: Event;
  salesEnded: boolean;
};

export function EventHeroCard({ event, salesEnded }: EventHeroCardProps) {
  const dateParts = formatEventDateParts(event.dateTime);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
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
          <div className="flex items-start gap-3 rounded-xl bg-muted/45 p-3.5">
            <Calendar className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Date &amp; Time
              </p>
              <p className="text-sm font-semibold text-foreground">
                {dateParts.fullDate}
              </p>
              <p className="text-xs text-muted-foreground">{dateParts.time}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-muted/45 p-3.5">
            <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Venue</p>
              <p className="text-sm font-semibold text-foreground break-words">
                {event.venue}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-muted/45 p-3.5">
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
  );
}
