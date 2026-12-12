"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type TicketType, ticketTypesApi } from "@/lib/api";

type EditTicketTypeFormProps = {
  ticketType: TicketType;
  onSaved: () => Promise<void> | void;
  onCancel: () => void;
};

/** Form for an event organizer to update a ticket type's name and price. */
export function EditTicketTypeForm({
  ticketType,
  onSaved,
  onCancel,
}: EditTicketTypeFormProps) {
  const toast = useToast();
  const [name, setName] = useState(ticketType.name);
  const [price, setPrice] = useState(String(ticketType.price));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(ticketType.name);
    setPrice(String(ticketType.price));
    setError(null);
  }, [ticketType.name, ticketType.price]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPrice = price.trim();
    const parsedPrice = Number(trimmedPrice);

    if (
      !trimmedName ||
      !trimmedPrice ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0
    ) {
      setError("Enter a valid tier name and a price greater than $0.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await ticketTypesApi.update(ticketType.id, {
        name: trimmedName,
        price: parsedPrice,
      });
      toast.success("Ticket tier updated", `${trimmedName} saved.`);
      await onSaved();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to update ticket type";
      setError(msg);
      toast.error("Update failed", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`edit-ticket-name-${ticketType.id}`}>Tier name</Label>
          <Input
            id={`edit-ticket-name-${ticketType.id}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`edit-ticket-price-${ticketType.id}`}>
            Price (USD)
          </Label>
          <Input
            id={`edit-ticket-price-${ticketType.id}`}
            type="number"
            min="0.01"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={submitting}>
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Save tier
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
