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
import { formatPrice } from "@/lib/utils";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function EventsPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [events, setEvents] = useState<Event[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedEventId, setExpandedEventId] = useState<number | null>(null);
  const [ticketTypesByEvent, setTicketTypesByEvent] = useState<
    Record<number, TicketType[]>
  >({});
  const [loadingTicketsFor, setLoadingTicketsFor] = useState<number | null>(
    null,
  );
  const [buyingTicketId, setBuyingTicketId] = useState<number | null>(null);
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

  async function toggleTicketTypes(eventId: number) {
    setStatusMessage(null);
    if (expandedEventId === eventId) {
      setExpandedEventId(null);
      return;
    }

    setExpandedEventId(eventId);
    if (ticketTypesByEvent[eventId]) return;

    setLoadingTicketsFor(eventId);
    try {
      const types = await ticketsApi.getTypesByEvent(eventId);
      setTicketTypesByEvent((prev) => ({
        ...prev,
        [eventId]: types ?? [],
      }));
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to load ticket types",
      });
    } finally {
      setLoadingTicketsFor(null);
    }
  }

  async function handleBuyTicket(eventId: number, ticketType: TicketType) {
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
        text: purchased?.id
          ? `Ticket #${purchased.id} purchased for ${ticketType.name}`
          : `Ticket purchased for ${ticketType.name}`,
      });
      const updated = await ticketsApi.getTypesByEvent(eventId);
      setTicketTypesByEvent((prev) => ({
        ...prev,
        [eventId]: updated ?? [],
      }));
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
          const ticketTypes = ticketTypesByEvent[event.id] ?? [];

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
                  {event.venue} · {formatDate(event.dateTime)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 flex-1">
                <p className="text-sm text-muted-foreground">
                  Sales end: {formatDate(event.salesEndDay)}
                </p>

                {isExpanded && (
                  <div className="border-t border-border pt-3 space-y-2">
                    {loadingTicketsFor === event.id ? (
                      <p className="text-sm text-muted-foreground">
                        Loading tickets...
                      </p>
                    ) : ticketTypes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No ticket types available.
                      </p>
                    ) : (
                      ticketTypes.map((tt) => {
                        const remaining = Math.max(
                          0,
                          tt.totalAvailable - tt.totalSold,
                        );
                        return (
                          <div
                            key={tt.id}
                            className="flex items-center justify-between gap-2 text-sm"
                          >
                            <div>
                              <span className="font-medium">{tt.name}</span>{" "}
                              <span className="text-muted-foreground">
                                · {formatPrice(tt.price)} · {remaining} left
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
