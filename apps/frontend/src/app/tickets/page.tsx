"use client";

import {
  Calendar,
  Check,
  Copy,
  Download,
  MapPin,
  QrCode,
  RefreshCw,
  Ticket as TicketIcon,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type Event,
  eventsApi,
  type Pagination,
  type Ticket,
  ticketsApi,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn, formatDateTime, formatPrice, parseUtcDate } from "@/lib/utils";

type TicketFilter = "all" | "valid" | "used";

/**
 * Resolves event metadata for a list of tickets using each ticket's embedded
 * ticket type relation (`ticket.type.eventId`) and `GET /api/events/id/:id`.
 */
async function resolveEventsForTickets(
  tickets: Ticket[],
): Promise<Record<string, Event>> {
  const uniqueEventIds = Array.from(
    new Set(
      tickets
        .map((t) => t.type?.eventId)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  if (uniqueEventIds.length === 0) {
    return {};
  }

  const results = await Promise.allSettled(
    uniqueEventIds.map((eventId) => eventsApi.get(eventId)),
  );
  const eventsById: Record<string, Event> = {};
  for (const result of results) {
    if (result.status === "fulfilled" && result.value) {
      eventsById[result.value.id] = result.value;
    }
  }
  return eventsById;
}

export default function MyTicketsPage() {
  const router = useRouter();
  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [eventsById, setEventsById] = useState<Record<string, Event>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TicketFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrTicket, setQrTicket] = useState<Ticket | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ticketsApi.listMine({ page, offset: 0 });
      const ownedTickets = res.data ?? [];
      const sorted = [...ownedTickets].sort((a, b) => {
        const timeA = parseUtcDate(a.createdAt)?.getTime() ?? 0;
        const timeB = parseUtcDate(b.createdAt)?.getTime() ?? 0;
        return timeB - timeA;
      });
      setTickets(sorted);
      setPagination(res.pagination);

      try {
        const resolved = await resolveEventsForTickets(sorted);
        setEventsById(resolved);
      } catch {
        // Keep base ticket info visible even if event enrichment fails.
        setEventsById({});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tickets");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (isSessionLoading) return;
    if (!session) {
      router.replace("/login");
      return;
    }
    loadTickets();
  }, [isSessionLoading, session, router, loadTickets]);

  const counts = useMemo(() => {
    let used = 0;
    for (const t of tickets) {
      if (t.isUsed) used += 1;
    }
    return {
      all: tickets.length,
      valid: tickets.length - used,
      used,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    if (filter === "valid") return tickets.filter((t) => !t.isUsed);
    if (filter === "used") return tickets.filter((t) => t.isUsed);
    return tickets;
  }, [tickets, filter]);

  useEffect(() => {
    if (!qrTicket) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQrTicket(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [qrTicket]);

  function handleDownloadQr() {
    if (!qrTicket || !qrCanvasRef.current) return;
    const dataUrl = qrCanvasRef.current.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `ticket-${qrTicket.code}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function handleCopyCode(ticket: Ticket) {
    try {
      await navigator.clipboard.writeText(ticket.code);
      setCopiedId(ticket.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === ticket.id ? null : current));
      }, 2000);
    } catch {
      // Clipboard may be unavailable in non-secure contexts; ignore silently.
    }
  }

  if (isSessionLoading || (!session && !error)) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-12 text-center text-muted-foreground">
        Loading...
      </div>
    );
  }

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const qrTicketType = qrTicket?.type ?? undefined;
  const qrEvent = qrTicketType?.eventId
    ? eventsById[qrTicketType.eventId]
    : undefined;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">My Tickets</h1>
          <p className="text-sm text-muted-foreground">
            {session?.user?.email
              ? `Tickets owned by ${session.user.email}`
              : "All tickets owned by your account"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadTickets}
            disabled={loading}
          >
            <RefreshCw
              className={cn("h-4 w-4 mr-2", loading && "animate-spin")}
            />
            Refresh
          </Button>
          <Link href="/events">
            <Button size="sm">Browse events</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive flex items-center justify-between gap-4">
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadTickets}
          >
            Try again
          </Button>
        </div>
      )}

      {!loading && tickets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {(
            [
              { key: "all", label: `All (${counts.all})` },
              { key: "valid", label: `Valid (${counts.valid})` },
              { key: "used", label: `Used (${counts.used})` },
            ] as const
          ).map((tab) => (
            <Button
              key={tab.key}
              type="button"
              size="sm"
              variant={filter === tab.key ? "default" : "outline"}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">
          Loading your tickets...
        </div>
      ) : tickets.length === 0 && page === 1 ? (
        <Card className="text-center py-8">
          <CardHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <TicketIcon className="h-6 w-6 text-muted-foreground" />
            </div>
            <CardTitle className="text-xl">No tickets yet</CardTitle>
            <CardDescription>
              You haven&apos;t purchased any tickets yet. Explore upcoming
              events to book your spot.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Link href="/events">
              <Button>Explore events</Button>
            </Link>
          </CardFooter>
        </Card>
      ) : filteredTickets.length === 0 ? (
        <div className="rounded-lg border border-border py-10 text-center text-sm text-muted-foreground">
          No {filter} tickets found.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTickets.map((ticket) => {
            const ticketType = ticket.type ?? undefined;
            const event = ticketType?.eventId
              ? eventsById[ticketType.eventId]
              : undefined;
            const isCopied = copiedId === ticket.id;

            return (
              <Card key={ticket.id} className="flex flex-col h-full">
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg leading-snug">
                      {event ? (
                        <Link
                          href={`/events/${event.slug}`}
                          className="hover:underline"
                        >
                          {event.name}
                        </Link>
                      ) : (
                        "Event Ticket"
                      )}
                    </CardTitle>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                        ticket.isUsed
                          ? "bg-muted text-muted-foreground"
                          : "bg-primary/15 text-primary",
                      )}
                    >
                      {ticket.isUsed ? "Used" : "Valid"}
                    </span>
                  </div>
                  {event && (
                    <CardDescription className="space-y-1">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatDateTime(event.dateTime)}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{event.venue}</span>
                      </span>
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="space-y-3 flex-1 text-sm">
                  {ticketType && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{ticketType.name}</span>
                      <span className="text-muted-foreground">
                        {formatPrice(ticketType.price)}
                      </span>
                    </div>
                  )}

                  <div className="rounded-md border border-border bg-muted/40 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">
                        Ticket code
                      </p>
                      <p className="font-mono text-base font-semibold tracking-wider">
                        {ticket.code}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyCode(ticket)}
                      aria-label={`Copy ticket code ${ticket.code}`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p>Purchased: {formatDateTime(ticket.createdAt)}</p>
                    {ticket.isUsed && ticket.usedAt && (
                      <p>Checked in: {formatDateTime(ticket.usedAt)}</p>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1"
                    onClick={() => setQrTicket(ticket)}
                  >
                    <QrCode className="h-4 w-4 mr-1.5" />
                    View QR code
                  </Button>
                  {event && (
                    <Link href={`/events/${event.slug}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full">
                        View event
                      </Button>
                    </Link>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {pagination && (pagination.totalPages > 1 || page > 1) && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Page {pagination.page} of {totalPages} · {pagination.totalItems}{" "}
            total
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {qrTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-dialog-title"
        >
          <button
            type="button"
            aria-label="Close QR code dialog"
            className="fixed inset-0 bg-black/50"
            onClick={() => setQrTicket(null)}
          />
          <Card className="relative z-10 w-full max-w-sm">
            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
              <div className="space-y-1">
                <CardTitle id="qr-dialog-title" className="text-lg">
                  {qrEvent?.name ?? "Ticket QR Code"}
                </CardTitle>
                <CardDescription>
                  {qrTicketType?.name
                    ? `${qrTicketType.name} · Present this QR code at entry`
                    : "Present this QR code at entry"}
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => setQrTicket(null)}
                aria-label="Close QR code dialog"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="flex flex-col items-center gap-4">
              <div className="rounded-lg border border-border bg-white p-3">
                <QRCodeCanvas
                  ref={qrCanvasRef}
                  value={qrTicket.code}
                  size={220}
                  marginSize={4}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <div className="text-center space-y-1">
                <p className="text-xs text-muted-foreground">Ticket code</p>
                <p className="font-mono text-lg font-semibold tracking-wider">
                  {qrTicket.code}
                </p>
              </div>
            </CardContent>

            <CardFooter className="gap-2">
              <Button
                type="button"
                className="flex-1"
                onClick={handleDownloadQr}
              >
                <Download className="h-4 w-4 mr-1.5" />
                Download QR code
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQrTicket(null)}
              >
                Close
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  );
}
