"use client";

import {
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Ticket as TicketIcon,
} from "lucide-react";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  type Event,
  type Ticket,
  type TicketType,
  ticketsApi,
} from "@/lib/api";
import {
  cn,
  formatCurrencyExact,
  formatDateTime,
  formatPrice,
} from "@/lib/utils";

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

type PurchasedEntry = {
  ticket: Ticket;
  ticketTypeName: string;
  price: string;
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
      {/* Progress Steps */}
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
        <div className="space-y-5">
          {error && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* Ticket holder info */}
          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Ticket Holder
            </p>
            <p className="text-sm font-medium text-foreground">
              {userName || "Attendee"}
            </p>
            {userEmail && (
              <p className="text-xs text-muted-foreground">{userEmail}</p>
            )}
          </div>

          {/* Line items */}
          <div className="rounded-xl border border-border divide-y divide-border">
            {lines.map(({ ticketType, quantity }) => (
              <div
                key={ticketType.id}
                className="flex items-center justify-between gap-3 p-4 text-sm"
              >
                <div>
                  <p className="font-semibold text-foreground">
                    {ticketType.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {quantity} × {formatPrice(ticketType.price)}
                  </p>
                </div>
                <p className="font-display font-semibold tabular-nums">
                  {formatCurrencyExact(Number(ticketType.price) * quantity)}
                </p>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 bg-muted/30 p-4">
              <span className="text-sm font-semibold">
                Total ({totalQuantity}{" "}
                {totalQuantity === 1 ? "ticket" : "tickets"})
              </span>
              <span className="font-display text-xl font-bold text-foreground tabular-nums">
                {formatCurrencyExact(totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-success/10 px-3.5 py-2.5 text-xs text-success">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Instant QR ticket delivery · Validated directly at{" "}
              <strong className="font-semibold">{event.venue}</strong>
            </span>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
              className="sm:w-32"
            >
              Back
            </Button>
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={submitting || totalQuantity === 0}
              onClick={handleConfirmPurchase}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Issuing passes...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  Confirm & Issue{" "}
                  {totalAmount === 0
                    ? "Free Pass"
                    : formatCurrencyExact(totalAmount)}
                </>
              )}
            </Button>
          </div>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <Lock className="h-3 w-3" />
            Tickets appear immediately in your digital wallet
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-foreground">
                Order confirmed
              </p>
              <p className="text-xs text-muted-foreground">
                Present any QR code below at the door to check in.
              </p>
            </div>
          </div>

          <div className="space-y-3 max-h-[46vh] overflow-y-auto pr-1">
            {purchased.map(({ ticket, ticketTypeName }) => (
              <div
                key={ticket.id}
                className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-border bg-muted/30 p-4"
              >
                <div className="rounded-xl border border-border bg-white p-2.5 shrink-0">
                  <QRCodeCanvas
                    value={ticket.code}
                    size={112}
                    marginSize={2}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#000000"
                  />
                </div>
                <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <Badge variant="default">{ticketTypeName}</Badge>
                    <Badge variant="success">Valid Pass</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Ticket Code</p>
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <span className="font-mono text-base font-bold tracking-wider">
                      {ticket.code}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleCopyCode(ticket.code)}
                      aria-label={`Copy ticket code ${ticket.code}`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    {copiedCode === ticket.code && (
                      <span className="text-xs text-success">Copied</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Link href="/tickets" className="flex-1">
              <Button className="w-full" size="lg">
                <TicketIcon className="h-4 w-4" />
                Open My Tickets
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => handleOpenChange(false)}
            >
              Done
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
