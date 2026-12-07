"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { eventsApi, type Event } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function EventPage() {
  const params = useParams();
  const id = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    eventsApi
      .get(id)
      .then((data) => {
        if (!cancelled) {
          const item = data?.[0];
          if (!item) {
            setNotFound(true);
            setLoading(false);
            return;
          }
          setEvent(item);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message ?? "Failed to load event");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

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

  return (
    <div className="p-4 max-w-2xl">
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
  );
}
