import { ShieldCheck } from "lucide-react";
import type { SelectedTicketLine } from "@/components/events/checkout-drawer";
import { Button } from "@/components/ui/button";
import { formatCurrencyExact } from "@/lib/utils";

type OrderSummarySidebarProps = {
  selectedLines: SelectedTicketLine[];
  totalCount: number;
  totalPrice: number;
  salesEnded: boolean;
  isSignedIn: boolean;
  onCheckout: () => void;
};

export function OrderSummarySidebar({
  selectedLines,
  totalCount,
  totalPrice,
  salesEnded,
  isSignedIn,
  onCheckout,
}: OrderSummarySidebarProps) {
  return (
    <>
      <aside className="hidden lg:block sticky top-24 rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold">Order Summary</h3>
          <p className="text-xs text-muted-foreground">
            {totalCount === 0
              ? "Select at least one ticket to continue."
              : `${totalCount} ${totalCount === 1 ? "pass" : "passes"} selected`}
          </p>
        </div>

        {selectedLines.length > 0 ? (
          <div className="space-y-2.5 border-y border-border py-4 text-sm">
            {selectedLines.map(({ ticketType, quantity }) => (
              <div
                key={ticketType.id}
                className="flex items-center justify-between gap-2"
              >
                <span className="text-muted-foreground truncate">
                  {quantity} × {ticketType.name}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatCurrencyExact(Number(ticketType.price) * quantity)}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 border-t border-border/60 font-display text-base font-bold">
              <span>Total</span>
              <span className="tabular-nums">
                {formatCurrencyExact(totalPrice)}
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            No tickets selected yet
          </div>
        )}

        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={totalCount === 0 || salesEnded}
          onClick={onCheckout}
        >
          {salesEnded
            ? "Sales Closed"
            : !isSignedIn && totalCount > 0
              ? "Sign in to Checkout"
              : totalCount === 0
                ? "Select Tickets"
                : `Checkout · ${formatCurrencyExact(totalPrice)}`}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-success" />
          Instant digital QR pass upon confirmation
        </p>
      </aside>

      <div className="fixed inset-x-0 bottom-16 md:bottom-0 z-30 lg:hidden border-t border-border bg-background/95 backdrop-blur-md px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">
              {totalCount === 0
                ? "Select tickets above"
                : `${totalCount} ${totalCount === 1 ? "ticket" : "tickets"}`}
            </p>
            <p className="font-display text-lg font-bold tabular-nums">
              {totalCount === 0 ? "$0.00" : formatCurrencyExact(totalPrice)}
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            disabled={totalCount === 0 || salesEnded}
            onClick={onCheckout}
          >
            {salesEnded
              ? "Sales Closed"
              : !isSignedIn && totalCount > 0
                ? "Sign in to Buy"
                : "Checkout"}
          </Button>
        </div>
      </div>
    </>
  );
}
