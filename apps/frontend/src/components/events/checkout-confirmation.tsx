import { CheckCircle2, Copy, Ticket as TicketIcon } from "lucide-react";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Ticket } from "@/lib/api";

export type PurchasedEntry = {
  ticket: Ticket;
  ticketTypeName: string;
  price: string;
};

type CheckoutConfirmationProps = {
  purchased: PurchasedEntry[];
  copiedCode: string | null;
  onCopyCode: (code: string) => void;
  onDone: () => void;
};

export function CheckoutConfirmation({
  purchased,
  copiedCode,
  onCopyCode,
  onDone,
}: CheckoutConfirmationProps) {
  return (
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
            className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-border bg-muted/30 p-4"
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
                  onClick={() => onCopyCode(ticket.code)}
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
        <Button type="button" variant="outline" size="lg" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
