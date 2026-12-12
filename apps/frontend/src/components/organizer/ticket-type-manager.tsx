"use client";

import { Edit3, Loader2, Plus, Ticket } from "lucide-react";
import { useState } from "react";
import { EditTicketTypeForm } from "@/components/organizer/edit-ticket-type-form";
import { useToast } from "@/components/providers/toast-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type TicketType, ticketTypesApi } from "@/lib/api";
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
  const toast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [totalAvailable, setTotalAvailable] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedPrice = Number(price);
    const parsedQty = Number(totalAvailable);

    if (
      !trimmedName ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      !Number.isInteger(parsedQty) ||
      parsedQty <= 0
    ) {
      setError("Enter a valid tier name, price (> $0), and quantity (>= 1).");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await ticketTypesApi.create({
        eventId,
        name: trimmedName,
        price: parsedPrice,
        totalAvailable: parsedQty,
        totalSold: 0,
      });
      setName("");
      setPrice("");
      setTotalAvailable("");
      toast.success("Ticket tier added", `${trimmedName} is now on sale.`);
      await onChanged();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to create ticket tier";
      setError(msg);
      toast.error("Couldn't add tier", msg);
    } finally {
      setSubmitting(false);
    }
  }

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
                className="rounded-2xl border border-border bg-card p-5 space-y-4"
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

      {/* Add Ticket Tier Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-border bg-muted/30 p-5 space-y-4"
      >
        <div>
          <h4 className="font-display text-base font-bold">
            Add New Ticket Tier
          </h4>
          <p className="text-xs text-muted-foreground">
            Create additional passes like VIP, Group, or Late Release.
          </p>
        </div>

        {error && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="new-tier-name">Tier Name</Label>
            <Input
              id="new-tier-name"
              placeholder="e.g. VIP Backstage"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-tier-price">Price (USD)</Label>
            <Input
              id="new-tier-price"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="49.00"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-tier-qty">Quantity</Label>
            <Input
              id="new-tier-qty"
              type="number"
              min="1"
              step="1"
              placeholder="50"
              value={totalAvailable}
              onChange={(e) => setTotalAvailable(e.target.value)}
              required
            />
          </div>
        </div>

        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Add ticket tier
        </Button>
      </form>
    </div>
  );
}
