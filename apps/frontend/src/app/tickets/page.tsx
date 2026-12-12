"use client";

import { RefreshCw, Ticket as TicketIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { TicketGridSkeleton } from "@/components/shared/page-skeleton";
import { DigitalTicketCard } from "@/components/tickets/digital-ticket-card";
import { TicketQrDialog } from "@/components/tickets/ticket-qr-dialog";
import {
  type TicketFilter,
  TicketWalletToolbar,
} from "@/components/tickets/ticket-wallet-toolbar";
import { Button } from "@/components/ui/button";
import {
  type Event,
  type Pagination,
  type Ticket,
  ticketsApi,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { resolveEventsForTickets } from "@/lib/tickets-helpers";
import { cn, parseUtcDate } from "@/lib/utils";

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
  const [query, setQuery] = useState("");
  const [qrTicket, setQrTicket] = useState<Ticket | null>(null);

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
        setEventsById(await resolveEventsForTickets(sorted));
      } catch {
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
      router.replace("/login?redirect=/tickets");
      return;
    }
    loadTickets();
  }, [isSessionLoading, session, router, loadTickets]);

  const counts = useMemo(() => {
    const used = tickets.filter((t) => t.isUsed).length;
    return {
      all: tickets.length,
      valid: tickets.length - used,
      used,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      if (filter === "valid" && t.isUsed) return false;
      if (filter === "used" && !t.isUsed) return false;
      if (q) {
        const ev = t.type?.eventId ? eventsById[t.type.eventId] : undefined;
        const matches =
          t.code.toLowerCase().includes(q) ||
          (t.type?.name.toLowerCase().includes(q) ?? false) ||
          (ev?.name.toLowerCase().includes(q) ?? false) ||
          (ev?.venue.toLowerCase().includes(q) ?? false);
        if (!matches) return false;
      }
      return true;
    });
  }, [tickets, filter, query, eventsById]);

  if (isSessionLoading || (!session && !error)) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10">
        <TicketGridSkeleton count={4} />
      </div>
    );
  }

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const qrEvent = qrTicket?.type?.eventId
    ? eventsById[qrTicket.type.eventId]
    : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-10 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            My Tickets
          </h1>
          <p className="text-sm text-muted-foreground">
            Digital passes for{" "}
            <span className="font-medium text-foreground">
              {session?.user?.email}
            </span>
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
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Refresh
          </Button>
          <Link href="/events">
            <Button size="sm">Browse events</Button>
          </Link>
        </div>
      </div>

      {!loading && !error && tickets.length > 0 && (
        <TicketWalletToolbar
          counts={counts}
          filter={filter}
          query={query}
          onFilterChange={setFilter}
          onQueryChange={setQuery}
        />
      )}

      {loading ? (
        <TicketGridSkeleton count={4} />
      ) : error ? (
        <ErrorState
          title="Couldn't load your tickets"
          message={error}
          onRetry={loadTickets}
        />
      ) : tickets.length === 0 && page === 1 ? (
        <EmptyState
          icon={TicketIcon}
          title="Your pass wallet is empty"
          description="Once you purchase a ticket, your scannable QR pass will appear right here."
          action={
            <Link href="/events">
              <Button>Explore upcoming events</Button>
            </Link>
          }
        />
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          icon={TicketIcon}
          title="No matching passes"
          description="No tickets match your current filter or search term."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredTickets.map((ticket) => (
            <DigitalTicketCard
              key={ticket.id}
              ticket={ticket}
              event={
                ticket.type?.eventId
                  ? eventsById[ticket.type.eventId]
                  : undefined
              }
              holderName={session?.user?.name ?? session?.user?.email}
              onOpenQr={setQrTicket}
            />
          ))}
        </div>
      )}

      {!loading && pagination && (pagination.totalPages > 1 || page > 1) && (
        <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-6">
          <p className="text-sm text-muted-foreground tabular-nums">
            Page {pagination.page} of {totalPages} · {pagination.totalItems}{" "}
            total
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <TicketQrDialog
        ticket={qrTicket}
        event={qrEvent}
        holderName={session?.user?.name ?? session?.user?.email}
        onClose={() => setQrTicket(null)}
      />
    </div>
  );
}
