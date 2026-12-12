"use client";

import {
  Calendar,
  Check,
  Copy,
  Download,
  MapPin,
  User as UserIcon,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useRef, useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Event, Ticket } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

type TicketQrDialogProps = {
  ticket: Ticket | null;
  event?: Event;
  holderName?: string | null;
  onClose: () => void;
};

export function TicketQrDialog({
  ticket,
  event,
  holderName,
  onClose,
}: TicketQrDialogProps) {
  const toast = useToast();
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  if (!ticket) return null;

  const ticketType = ticket.type ?? undefined;

  function handleDownloadQr() {
    if (!ticket || !qrCanvasRef.current) return;
    const dataUrl = qrCanvasRef.current.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `entryplug-${ticket.code}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success("QR pass downloaded");
  }

  async function handleCopy() {
    if (!ticket) return;
    try {
      await navigator.clipboard.writeText(ticket.code);
      setCopied(true);
      toast.success("Ticket ID copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy ticket ID");
    }
  }

  return (
    <Dialog
      open={Boolean(ticket)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={event?.name ?? "Entry Pass"}
      description={
        ticketType?.name
          ? `${ticketType.name} · Present at venue entrance`
          : "Present this pass at venue entrance"
      }
      maxWidthClass="max-w-sm"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant={ticket.isUsed ? "secondary" : "success"}>
            {ticket.isUsed ? "Already Checked In" : "Valid for Entry"}
          </Badge>
          {ticketType?.name && (
            <Badge variant="outline">{ticketType.name}</Badge>
          )}
        </div>

        {/* High-contrast white QR container for reliable scanning in dark mode too */}
        <div className="rounded-2xl border-2 border-border bg-white p-4 shadow-sm">
          <QRCodeCanvas
            ref={qrCanvasRef}
            value={ticket.code}
            size={232}
            marginSize={3}
            level="M"
            bgColor="#ffffff"
            fgColor="#000000"
          />
        </div>

        <div className="w-full rounded-xl border border-border bg-muted/40 p-3.5 text-center space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Ticket ID
          </p>
          <div className="flex items-center justify-center gap-2">
            <code className="font-mono text-lg font-bold tracking-widest text-foreground">
              {ticket.code}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy ticket ID"
              className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {copied ? (
                <Check className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {(event || holderName) && (
          <div className="w-full space-y-1.5 text-xs text-muted-foreground border-t border-border pt-3">
            {holderName && (
              <p className="flex items-center gap-2">
                <UserIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="font-medium text-foreground">
                  {holderName}
                </span>
              </p>
            )}
            {event && (
              <>
                <p className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>{formatDateTime(event.dateTime)}</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{event.venue}</span>
                </p>
              </>
            )}
          </div>
        )}

        <div className="flex w-full gap-2">
          <Button type="button" className="flex-1" onClick={handleDownloadQr}>
            <Download className="h-4 w-4" />
            Download PNG
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
