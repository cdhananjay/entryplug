"use client";

import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ticketTypesApi } from "@/lib/api";

type CreateTicketTierFormProps = {
  eventId: string;
  onCreated: () => Promise<void> | void;
};

export function CreateTicketTierForm({
  eventId,
  onCreated,
}: CreateTicketTierFormProps) {
  const toast = useToast();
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
      await onCreated();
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
    <form
      onSubmit={handleCreate}
      className="rounded-xl border border-border bg-muted/30 p-5 space-y-4"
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
  );
}
