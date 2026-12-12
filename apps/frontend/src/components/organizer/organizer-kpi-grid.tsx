import { Calendar, DollarSign, Ticket, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrencyExact } from "@/lib/utils";

type OrganizerKpiGridProps = {
  loading: boolean;
  totalEvents: number;
  totalSold: number;
  totalRevenue: number;
  staffCount: number;
};

export function OrganizerKpiGrid({
  loading,
  totalEvents,
  totalSold,
  totalRevenue,
  staffCount,
}: OrganizerKpiGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>Published Events</span>
          <Calendar className="h-4 w-4 text-primary" />
        </div>
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {totalEvents}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>Tickets Sold</span>
          <Ticket className="h-4 w-4 text-success" />
        </div>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {totalSold}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>Gross Ticket Sales</span>
          <DollarSign className="h-4 w-4 text-brand-coral" />
        </div>
        {loading ? (
          <Skeleton className="h-8 w-28" />
        ) : (
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {formatCurrencyExact(totalRevenue)}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>Assigned Staff</span>
          <Users className="h-4 w-4 text-primary" />
        </div>
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {staffCount}
          </p>
        )}
      </div>
    </div>
  );
}
