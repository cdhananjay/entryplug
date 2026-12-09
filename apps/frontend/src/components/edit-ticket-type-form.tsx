"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type TicketType, ticketsApi } from "@/lib/api";

type EditTicketTypeFormProps = {
  eventId: string;
  ticketType: TicketType;
  onSaved: () => Promise<void> | void;
  onCancel: () => void;
};

/** Form for an event admin to update a ticket type's name and price via query params. */
export function EditTicketTypeForm({
  eventId,
  ticketType,
  onSaved,
  onCancel,
}: EditTicketTypeFormProps) {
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
      parsedPrice < 0
    ) {
      setError("Please enter a valid ticket type name and non-negative price.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await ticketsApi.updateType(eventId, ticketType.id, {
        name: trimmedName,
        price: trimmedPrice,
      });
      await onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update ticket type",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`edit-ticket-name-${ticketType.id}`}>
            Ticket type name
          </Label>
          <Input
            id={`edit-ticket-name-${ticketType.id}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor={`edit-ticket-price-${ticketType.id}`}>Price</Label>
          <Input
            id={`edit-ticket-price-${ticketType.id}`}
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={submitting}>
          Save changes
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
