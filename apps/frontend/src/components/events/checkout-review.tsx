import { CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react";
import type { SelectedTicketLine } from "@/components/events/checkout-drawer";
import { Button } from "@/components/ui/button";
import { formatCurrencyExact, formatPrice } from "@/lib/utils";

type CheckoutReviewProps = {
  venue: string;
  lines: SelectedTicketLine[];
  totalQuantity: number;
  totalAmount: number;
  userEmail?: string | null;
  userName?: string | null;
  error: string | null;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function CheckoutReview({
  venue,
  lines,
  totalQuantity,
  totalAmount,
  userEmail,
  userName,
  error,
  submitting,
  onCancel,
  onConfirm,
}: CheckoutReviewProps) {
  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive">
          {error}
        </div>
      )}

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

      <div className="rounded-xl border border-border divide-y divide-border">
        {lines.map(({ ticketType, quantity }) => (
          <div
            key={ticketType.id}
            className="flex items-center justify-between gap-3 p-4 text-sm"
          >
            <div>
              <p className="font-semibold text-foreground">{ticketType.name}</p>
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
            Total ({totalQuantity} {totalQuantity === 1 ? "ticket" : "tickets"})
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
          <strong className="font-semibold">{venue}</strong>
        </span>
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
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
          onClick={onConfirm}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Issuing passes...
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4" />
              Confirm &amp; Issue{" "}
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
  );
}
