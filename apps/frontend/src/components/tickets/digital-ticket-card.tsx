"use client";

import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  QrCode,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Event, Ticket } from "@/lib/api";
import { getEventPalette } from "@/lib/event-visuals";
import { cn, formatDateTime, formatPrice } from "@/lib/utils";

type DigitalTicketCardProps = {
  ticket: Ticket;
  event?: Event;
  holderName?: string | null;
  onOpenQr: (ticket: Ticket) => void;
};

export function DigitalTicketCard({
  ticket,
  event,
  holderName,
  onOpenQr,
}: DigitalTicketCardProps) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const ticketType = ticket.type ?? undefined;
  const palette = getEventPalette(
    event?.id ?? ticketType?.eventId ?? ticket.id,
  );

  async function handleCopy() {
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
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-sm transition-all duration-200 hover:shadow-md",
        ticket.isUsed && "opacity-85",
      )}
    >
      {/* Pass Header Banner */}
      <div
        className={cn(
          "relative bg-gradient-to-br p-5 text-white",
          palette.gradient,
          ticket.isUsed && "grayscale-[35%]",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <Badge
            variant="outline"
            className="border-white/30 bg-black/25 text-white backdrop-blur-sm"
          >
            {ticketType?.name ?? "Standard Pass"}
          </Badge>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm",
              ticket.isUsed
                ? "bg-black/40 text-white/90"
                : "bg-emerald-400/90 text-emerald-950",
            )}
          >
            {ticket.isUsed ? "Checked In" : "Valid Pass"}
          </span>
        </div>

        <h3 className="mt-3 font-display text-xl font-bold leading-snug">
          {event ? (
            <Link
              href={`/events/${event.slug}`}
              className="hover:underline underline-offset-4"
            >
              {event.name}
            </Link>
          ) : (
            "Event Pass"
          )}
        </h3>

        {event && (
          <div className="mt-2.5 space-y-1 text-xs text-white/90">
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{formatDateTime(event.dateTime)}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{event.venue}</span>
            </p>
          </div>
        )}
      </div>

      {/* Perforated Divider */}
      <div className="relative flex items-center bg-card px-4">
        <div className="absolute -left-3 h-6 w-6 rounded-full border border-border bg-background" />
        <div className="w-full border-t-2 border-dashed border-border" />
        <div className="absolute -right-3 h-6 w-6 rounded-full border border-border bg-background" />
      </div>

      {/* Pass Details & Inline QR Preview */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 space-y-2.5 flex-1">
            {holderName && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Pass Holder
                </p>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground truncate">
                  <UserIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate">{holderName}</span>
                </p>
              </div>
            )}

            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Ticket Code
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <code className="font-mono text-sm font-bold tracking-wider text-foreground">
                  {ticket.code}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={`Copy ticket code ${ticket.code}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {ticketType && (
              <p className="text-xs text-muted-foreground tabular-nums">
                Paid {formatPrice(ticketType.price)}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenQr(ticket)}
            aria-label={`Enlarge QR code for ${event?.name ?? ticket.code}`}
            className="group relative shrink-0 rounded-2xl border border-border bg-white p-2 shadow-2xs transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <QRCodeCanvas
              value={ticket.code}
              size={84}
              marginSize={1}
              level="M"
              bgColor="#ffffff"
              fgColor="#000000"
            />
          </button>
        </div>

        <div className="space-y-1 text-[11px] text-muted-foreground border-t border-border/70 pt-3">
          <p>Purchased: {formatDateTime(ticket.createdAt)}</p>
          {ticket.isUsed && ticket.usedAt && (
            <p className="text-foreground font-medium">
              Checked in: {formatDateTime(ticket.usedAt)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            className="flex-1"
            onClick={() => onOpenQr(ticket)}
          >
            <QrCode className="h-4 w-4" />
            Show Entry QR
          </Button>
          {event && (
            <Link href={`/events/${event.slug}`}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`View ${event.name} details`}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
