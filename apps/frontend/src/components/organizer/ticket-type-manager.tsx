"use client";

import { Edit3, Ticket } from "lucide-react";
import { useState } from "react";
import { CreateTicketTierForm } from "@/components/organizer/create-ticket-tier-form";
import { EditTicketTypeForm } from "@/components/organizer/edit-ticket-type-form";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TicketType } from "@/lib/api";
import { formatCurrencyExact, getTicketAvailability } from "@/lib/utils";

type TicketTypeManagerProps = {
  eventId: string;
  ticketTypes: TicketType[];
  onChanged: () => Promise<void> | void;
};

export function TicketTypeManager({
  eventId,
  ticketTypes,
  onChanged,
}: TicketTypeManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {ticketTypes.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No ticket tiers yet"
          description="Add your first ticket tier below so attendees can start buying passes."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ticketTypes.map((tt) => {
            const { remaining, total } = getTicketAvailability(tt);
            const pctSold =
              total > 0 ? Math.round((tt.totalSold / total) * 100) : 0;
            const tierRevenue = Number(tt.price) * tt.totalSold;

            return (
              <div
                key={tt.id}
                className="rounded-xl border border-border bg-card p-5 space-y-4"
              >
                {editingId === tt.id ? (
                  <EditTicketTypeForm
                    ticketType={tt}
                    onSaved={async () => {
                      setEditingId(null);
                      await onChanged();
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-display text-base font-bold">
                            {tt.name}
                          </h4>
                          <Badge
                            variant={
                              remaining === 0 ? "destructive" : "success"
                            }
                          >
                            {remaining === 0 ? "Sold out" : `${remaining} left`}
                          </Badge>
                        </div>
                        <p className="mt-1 font-display text-xl font-extrabold text-primary tabular-nums">
                          {formatCurrencyExact(tt.price)}
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingId(tt.id)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                        <span>
                          {tt.totalSold} / {total} sold ({pctSold}%)
                        </span>
                        <span className="font-medium text-foreground">
                          {formatCurrencyExact(tierRevenue)} rev
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{ width: `${pctSold}%` }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <CreateTicketTierForm eventId={eventId} onCreated={onChanged} />
    </div>
  );
}
