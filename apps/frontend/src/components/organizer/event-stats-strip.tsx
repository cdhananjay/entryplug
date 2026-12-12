import { Calendar, DollarSign, MapPin, Ticket, Users } from "lucide-react";
import { formatCurrencyExact, formatDateTime } from "@/lib/utils";

type EventStatsStripProps = {
  sold: number;
  remaining: number;
  revenue: number;
  staffCount: number;
  salesEndDay: string;
  venue: string;
};

export function EventStatsStrip({
  sold,
  remaining,
  revenue,
  staffCount,
  salesEndDay,
  venue,
}: EventStatsStripProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-border bg-card p-4 space-y-1">
        <p className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Tickets Sold</span>
          <Ticket className="h-4 w-4 text-primary" />
        </p>
        <p className="font-display text-2xl font-extrabold tabular-nums">
          {sold}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            / {sold + remaining}
          </span>
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-1">
        <p className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Revenue</span>
          <DollarSign className="h-4 w-4 text-success" />
        </p>
        <p className="font-display text-2xl font-extrabold tabular-nums">
          {formatCurrencyExact(revenue)}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-1">
        <p className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Door Staff</span>
          <Users className="h-4 w-4 text-brand-coral" />
        </p>
        <p className="font-display text-2xl font-extrabold tabular-nums">
          {staffCount}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-1">
        <p className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Sales Close</span>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </p>
        <p className="text-sm font-semibold text-foreground">
          {formatDateTime(salesEndDay)}
        </p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground truncate">
          <MapPin className="h-3 w-3 shrink-0" />
          {venue}
        </p>
      </div>
    </div>
  );
}
