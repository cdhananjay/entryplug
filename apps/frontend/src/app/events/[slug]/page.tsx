"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { EditTicketTypeForm } from "@/components/edit-ticket-type-form";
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
  ApiClientError,
  type Event,
  eventsApi,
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

function EventPageContent() {
  const params = useParams();
  const router = useRouter();
  const rawSlug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const slug = rawSlug?.trim() ?? "";
  const { data: session } = authClient.useSession();
  const [event, setEvent] = useState<Event | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ticketsError, setTicketsError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [editingTicketId, setEditingTicketId] = useState<number | null>(null);
  const [buyingTicketId, setBuyingTicketId] = useState<number | null>(null);
  const [buySuccess, setBuySuccess] = useState<string | null>(null);
  const [buyError, setBuyError] = useState<string | null>(null);

  const reloadTicketTypes = useCallback(async (eventId: number) => {
    setTicketsError(null);
    try {
      const data = await ticketsApi.getTypesByEvent(eventId);
      setTicketTypes(data ?? []);
    } catch (err) {
      setTicketsError(
        err instanceof Error ? err.message : "Failed to load ticket types",
      );
    }
  }, []);

  async function handleBuyTicket(ticketType: TicketType) {
    if (!session) {
      router.push("/login");
      return;
    }
    if (!event) return;

    setBuyError(null);
    setBuySuccess(null);
    setBuyingTicketId(ticketType.id);
    try {
      const purchased = await ticketsApi.buy(ticketType.id);
      setBuySuccess(
        purchased?.id
          ? `Ticket #${purchased.id} purchased for ${ticketType.name}`
          : `Ticket purchased for ${ticketType.name}`,
      );
      await reloadTicketTypes(event.id);
    } catch (err) {
      setBuyError(err instanceof Error ? err.message : "Failed to buy ticket");
    } finally {
      setBuyingTicketId(null);
    }
  }

  useEffect(() => {
    let cancelled = false;

    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setTicketsError(null);
    setNotFound(false);
    setEvent(null);
    setTicketTypes([]);
    setEditingTicketId(null);

    async function loadEvent() {
      try {
        const item = await eventsApi.getBySlug(slug);
        if (cancelled) return;

        if (!item) {
          setNotFound(true);
          setLoading(false);
          return;
        }

        setEvent(item);

        try {
          const types = await ticketsApi.getTypesByEvent(item.id);
          if (!cancelled) {
            setTicketTypes(types ?? []);
          }
        } catch (ticketsErr) {
          if (!cancelled) {
            setTicketsError(
              ticketsErr instanceof Error
                ? ticketsErr.message
                : "Failed to load ticket types",
            );
          }
        }

        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.statusCode === 404) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load event");
        setLoading(false);
      }
    }

    loadEvent();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return <div className="p-4">Loading event...</div>;
  }

  if (notFound) {
    return <div className="p-4">Event not found.</div>;
  }

  if (error) {
    return <div className="p-4 text-destructive">{error}</div>;
  }

  if (!event) {
    return <div className="p-4">Event not found.</div>;
  }

  const isEventAdmin = Boolean(
    session?.user?.id && event.adminId === session.user.id,
  );

  return (
    <div className="p-4 max-w-2xl space-y-6">
      <div>
        <Link href="/events" className="text-sm text-primary mb-4 block">
          Back to events
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>{event.name}</CardTitle>
            <CardDescription>
              {event.venue} · {formatDate(event.dateTime)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-2">
              <strong>Sales end:</strong> {formatDate(event.salesEndDay)}
            </p>
            <p className="mb-2">
              <strong>Admin:</strong> {event.adminId}
            </p>
          </CardContent>
        </Card>
      </div>

      <section aria-labelledby="ticket-types-heading" className="space-y-3">
        <h2 id="ticket-types-heading" className="text-xl font-semibold">
          Ticket Types
        </h2>
        {buyError && <p className="text-sm text-destructive">{buyError}</p>}
        {buySuccess && <p className="text-sm text-green-700">{buySuccess}</p>}
        {ticketsError ? (
          <p className="text-sm text-destructive">{ticketsError}</p>
        ) : ticketTypes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No ticket types available for this event.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {ticketTypes.map((ticketType) => {
              const remaining = Math.max(
                0,
                ticketType.totalAvailable - ticketType.totalSold,
              );
              return (
                <Card key={ticketType.id}>
                  <CardHeader>
                    <CardTitle className="text-lg">{ticketType.name}</CardTitle>
                    <CardDescription>
                      {formatPrice(ticketType.price)}
                    </CardDescription>
                  </CardHeader>
                  {isEventAdmin && editingTicketId === ticketType.id ? (
                    <CardContent>
                      <EditTicketTypeForm
                        eventId={event.id}
                        ticketType={ticketType}
                        onSaved={async () => {
                          setEditingTicketId(null);
                          await reloadTicketTypes(event.id);
                        }}
                        onCancel={() => setEditingTicketId(null)}
                      />
                    </CardContent>
                  ) : (
                    <>
                      <CardContent className="space-y-1 text-sm">
                        <p>
                          <strong>Remaining:</strong> {remaining} /{" "}
                          {ticketType.totalAvailable}
                        </p>
                        <p className="text-muted-foreground">
                          <strong>Sold:</strong> {ticketType.totalSold}
                        </p>
                      </CardContent>
                      <CardFooter className="gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={
                            remaining <= 0 || buyingTicketId === ticketType.id
                          }
                          onClick={() => handleBuyTicket(ticketType)}
                        >
                          {remaining <= 0
                            ? "Sold out"
                            : buyingTicketId === ticketType.id
                              ? "Buying..."
                              : session
                                ? "Buy ticket"
                                : "Sign in to buy"}
                        </Button>
                        {isEventAdmin && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingTicketId(ticketType.id)}
                          >
                            Edit
                          </Button>
                        )}
                      </CardFooter>
                    </>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function EventPage() {
  return (
    <Suspense fallback={<div className="p-4">Loading event...</div>}>
      <EventPageContent />
    </Suspense>
  );
}
