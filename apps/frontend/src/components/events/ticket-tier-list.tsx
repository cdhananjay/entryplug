import { Edit3, Minus, Plus, Ticket as TicketIcon } from "lucide-react";
import Link from "next/link";
import { EditTicketTypeForm } from "@/components/organizer/edit-ticket-type-form";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TicketType } from "@/lib/api";
import { cn, formatPrice, getTicketAvailability } from "@/lib/utils";

type TicketTierListProps = {
  eventId: string;
  ticketTypes: TicketType[];
  quantities: Record<string, number>;
  salesEnded: boolean;
  isEventAdmin: boolean;
  editingTicketId: string | null;
  onEditTicket: (id: string | null) => void;
  onUpdateQuantity: (ticketType: TicketType, delta: number) => void;
  onReloadTicketTypes: (eventId: string) => Promise<void>;
};

export function TicketTierList({
  eventId,
  ticketTypes,
  quantities,
  salesEnded,
  isEventAdmin,
  editingTicketId,
  onEditTicket,
  onUpdateQuantity,
  onReloadTicketTypes,
}: TicketTierListProps) {
  return (
    <section
      aria-labelledby="ticket-types-heading"
      className="lg:col-span-2 space-y-4"
    >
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
              <Link href={`/organizer/events/${eventId}`}>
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
                  "rounded-xl border bg-card p-5 transition-colors",
                  qty > 0
                    ? "border-primary ring-1 ring-primary/30 shadow-sm"
                    : "border-border",
                )}
              >
                {isEventAdmin && editingTicketId === tt.id ? (
                  <EditTicketTypeForm
                    ticketType={tt}
                    onSaved={async () => {
                      onEditTicket(null);
                      await onReloadTicketTypes(eventId);
                    }}
                    onCancel={() => onEditTicket(null)}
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
                          <Badge variant="warning">Only {remaining} left</Badge>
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
                          onClick={() => onEditTicket(tt.id)}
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
                          onClick={() => onUpdateQuantity(tt, -1)}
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
                          onClick={() => onUpdateQuantity(tt, 1)}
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
  );
}
