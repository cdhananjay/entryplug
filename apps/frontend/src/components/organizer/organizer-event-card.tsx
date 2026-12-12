import {
  Edit3,
  ExternalLink,
  MapPin,
  Settings,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Event } from "@/lib/api";
import { getEventPriceSummary } from "@/lib/event-visuals";
import { formatDateTime, parseUtcDate } from "@/lib/utils";

type OrganizerEventCardProps = {
  event: Event;
  onEdit: (event: Event) => void;
  onDelete: (event: Event) => void;
};

export function OrganizerEventCard({
  event,
  onEdit,
  onDelete,
}: OrganizerEventCardProps) {
  const summary = getEventPriceSummary(event);
  const isUpcoming =
    (parseUtcDate(event.dateTime)?.getTime() ?? 0) >= Date.now();
  const staffCount = event.staff?.length ?? 0;

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-xs">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Badge variant={isUpcoming ? "success" : "secondary"}>
            {isUpcoming ? "Upcoming" : "Past"}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {formatDateTime(event.dateTime)}
          </span>
        </div>

        <h3 className="font-display text-xl font-bold text-foreground">
          <Link
            href={`/organizer/events/${event.id}`}
            className="hover:text-primary transition-colors"
          >
            {event.name}
          </Link>
        </h3>

        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{event.venue}</span>
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground tabular-nums">
          <span>
            <strong className="text-foreground">{summary.totalSold}</strong> /{" "}
            {summary.totalCapacity} sold
          </span>
          <span>·</span>
          <span>{(event.ticketTypes ?? []).length} tier(s)</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {staffCount} staff
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5">
        <Link href={`/organizer/events/${event.id}`}>
          <Button size="sm">
            <Settings className="h-3.5 w-3.5" />
            Manage
          </Button>
        </Link>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onEdit(event)}
        >
          <Edit3 className="h-3.5 w-3.5" />
          Edit
        </Button>
        <Link href={`/events/${event.slug}`}>
          <Button variant="ghost" size="sm">
            <ExternalLink className="h-3.5 w-3.5" />
            Public
          </Button>
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="ml-auto text-destructive hover:bg-destructive/10"
          aria-label={`Delete ${event.name}`}
          onClick={() => onDelete(event)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}
