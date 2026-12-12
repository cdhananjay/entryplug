"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  type TicketType,
  ticketsApi,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  formatDateTime,
  formatPrice,
  getTicketAvailability,
} from "@/lib/utils";

export default function EventsPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [events, setEvents] = useState<Event[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [buyingTicketId, setBuyingTicketId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    eventsApi
      .list({ page, offset: 0 })
      .then((res) => {
        if (!cancelled) {
          setEvents(res.data ?? []);
          setPagination(res.pagination);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message ?? "Failed to load events");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  function toggleTicketTypes(eventId: string) {
    setStatusMessage(null);
    setExpandedEventId((prev) => (prev === eventId ? null : eventId));
  }

  async function handleBuyTicket(eventId: string, ticketType: TicketType) {
    if (!session) {
      router.push("/login");
      return;
    }

    setStatusMessage(null);
    setBuyingTicketId(ticketType.id);
    try {
      const purchased = await ticketsApi.buy(ticketType.id);
      setStatusMessage({
        type: "success",
        text: purchased?.code
          ? `Ticket purchased for ${ticketType.name} (Code: ${purchased.code})`
          : purchased?.id
            ? `Ticket #${purchased.id} purchased for ${ticketType.name}`
            : `Ticket purchased for ${ticketType.name}`,
      });
      const updatedEvent = await eventsApi.get(eventId);
      if (updatedEvent) {
        setEvents((prev) =>
          prev.map((ev) => (ev.id === eventId ? updatedEvent : ev)),
        );
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to buy ticket",
      });
    } finally {
      setBuyingTicketId(null);
    }
  }

  if (loading) {
    return <div className="p-4">Loading events...</div>;
  }

  if (error) {
    return <div className="p-4 text-destructive">{error}</div>;
  }

  if (events.length === 0 && page === 1) {
    return <div className="p-4">No events found.</div>;
  }

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Events</h1>
      {statusMessage && (
        <p
          className={`mb-4 text-sm ${
            statusMessage.type === "error"
              ? "text-destructive"
              : "text-green-700"
          }`}
        >
          {statusMessage.text}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => {
          const isExpanded = expandedEventId === event.id;
          const ticketTypes = event.ticketTypes ?? [];

          return (
            <Card key={event.id} className="flex flex-col">
              <CardHeader>
                <CardTitle>
                  <Link
                    href={`/events/${event.slug}`}
                    className="hover:underline"
                  >
                    {event.name}
                  </Link>
                </CardTitle>
                <CardDescription>
                  {event.venue} · {formatDateTime(event.dateTime)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 flex-1">
                <p className="text-sm text-muted-foreground">
                  Sales end: {formatDateTime(event.salesEndDay)}
                </p>

                {isExpanded && (
                  <div className="border-t border-border pt-3 space-y-2">
                    {ticketTypes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No ticket types available.
                      </p>
                    ) : (
                      ticketTypes.map((tt) => {
                        const { remaining, total } = getTicketAvailability(tt);
                        return (
                          <div
                            key={tt.id}
                            className="flex items-center justify-between gap-2 text-sm"
                          >
                            <div>
                              <span className="font-medium">{tt.name}</span>{" "}
                              <span className="text-muted-foreground">
                                · {formatPrice(tt.price)} · {remaining} /{" "}
                                {total} left
                              </span>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              disabled={
                                remaining <= 0 || buyingTicketId === tt.id
                              }
                              onClick={() => handleBuyTicket(event.id, tt)}
                            >
                              {remaining <= 0
                                ? "Sold out"
                                : buyingTicketId === tt.id
                                  ? "Buying..."
                                  : session
                                    ? "Buy"
                                    : "Sign in"}
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </CardContent>
              <CardFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => toggleTicketTypes(event.id)}
                >
                  {isExpanded ? "Hide tickets" : "Buy tickets"}
                </Button>
                <Link href={`/events/${event.slug}`}>
                  <Button type="button" variant="ghost" size="sm">
                    Details
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      {(totalPages > 1 || page > 1) && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Page {pagination?.page ?? page} of {totalPages}
            {pagination ? ` · ${pagination.totalItems} total` : ""}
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
    </div>
  );
}
