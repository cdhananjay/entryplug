"use client";

import { useState } from "react";
import {
  CheckoutConfirmation,
  type PurchasedEntry,
} from "@/components/events/checkout-confirmation";
import { CheckoutReview } from "@/components/events/checkout-review";
import { useToast } from "@/components/providers/toast-provider";
import { Dialog } from "@/components/ui/dialog";
import { type Event, type TicketType, ticketsApi } from "@/lib/api";
import { cn, formatDateTime } from "@/lib/utils";

export type SelectedTicketLine = {
  ticketType: TicketType;
  quantity: number;
};

type CheckoutDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: Event;
  lines: SelectedTicketLine[];
  userEmail?: string | null;
  userName?: string | null;
  onSuccess: () => Promise<void> | void;
};

export function CheckoutDrawer({
  open,
  onOpenChange,
  event,
  lines,
  userEmail,
  userName,
  onSuccess,
}: CheckoutDrawerProps) {
  const toast = useToast();
  const [step, setStep] = useState<"review" | "confirmed">("review");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [purchased, setPurchased] = useState<PurchasedEntry[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const totalQuantity = lines.reduce((sum, l) => sum + l.quantity, 0);
  const totalAmount = lines.reduce(
    (sum, l) => sum + Number(l.ticketType.price) * l.quantity,
    0,
  );

  function handleOpenChange(next: boolean) {
    if (!next && !submitting) {
      setStep("review");
      setError(null);
      setPurchased([]);
    }
    onOpenChange(next);
  }

  async function handleConfirmPurchase() {
    if (lines.length === 0) return;
    setError(null);
    setSubmitting(true);

    const results: PurchasedEntry[] = [];
    try {
      for (const line of lines) {
        for (let i = 0; i < line.quantity; i++) {
          const ticket = await ticketsApi.buy(line.ticketType.id);
          if (ticket) {
            results.push({
              ticket,
              ticketTypeName: line.ticketType.name,
              price: line.ticketType.price,
            });
          }
        }
      }
      setPurchased(results);
      setStep("confirmed");
      toast.success(
        `${results.length} ${results.length === 1 ? "ticket" : "tickets"} issued!`,
        "Your QR passes are ready for entry.",
      );
      await onSuccess();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to complete purchase";
      setError(msg);
      if (results.length > 0) {
        setPurchased(results);
        await onSuccess();
      }
      toast.error("Purchase interrupted", msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success("Ticket code copied");
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title={
        step === "review" ? "Complete your order" : "You're going! Passes ready"
      }
      description={
        step === "review"
          ? `${event.name} · ${formatDateTime(event.dateTime)}`
          : `Issued for ${event.name}`
      }
      maxWidthClass="max-w-xl"
      hideCloseButton={submitting}
    >
      <div className="mb-5 flex items-center gap-2 text-xs font-medium">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          1. Select
        </span>
        <span className="h-px flex-1 bg-border" />
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
            step === "review"
              ? "bg-primary text-primary-foreground"
              : "bg-success/15 text-success",
          )}
        >
          2. Checkout
        </span>
        <span className="h-px flex-1 bg-border" />
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
            step === "confirmed"
              ? "bg-success text-success-foreground"
              : "bg-muted text-muted-foreground",
          )}
        >
          3. QR Pass
        </span>
      </div>

      {step === "review" ? (
        <CheckoutReview
          venue={event.venue}
          lines={lines}
          totalQuantity={totalQuantity}
          totalAmount={totalAmount}
          userEmail={userEmail}
          userName={userName}
          error={error}
          submitting={submitting}
          onCancel={() => handleOpenChange(false)}
          onConfirm={handleConfirmPurchase}
        />
      ) : (
        <CheckoutConfirmation
          purchased={purchased}
          copiedCode={copiedCode}
          onCopyCode={handleCopyCode}
          onDone={() => handleOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
