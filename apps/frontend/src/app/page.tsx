"use client";

import {
  CalendarPlus,
  CheckCircle2,
  Compass,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EventCard } from "@/components/events/event-card";
import { EventCover } from "@/components/events/event-cover";
import { useRole } from "@/components/providers/role-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { EventGridSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { type Event, eventsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getEventPriceSummary } from "@/lib/event-visuals";
import { formatDateTime, formatPrice, parseUtcDate } from "@/lib/utils";

function LeadEventBanner({ event }: { event: Event }) {
  const { minPrice, totalRemaining, hasTickets } = getEventPriceSummary(event);
  const salesEnded =
    (parseUtcDate(event.salesEndDay)?.getTime() ?? Infinity) < Date.now();
  const isSoldOut = hasTickets && totalRemaining === 0;

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group grid overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs hover-lift hover:border-primary/50 md:grid-cols-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="md:col-span-5">
        <EventCover event={event} className="h-56 md:h-full min-h-[220px]" />
      </div>
      <div className="flex flex-col justify-between gap-5 p-6 sm:p-7 md:col-span-7">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-primary">
              Featured upcoming event
            </span>
            {salesEnded ? (
              <Badge variant="secondary">Sales closed</Badge>
            ) : isSoldOut ? (
              <Badge variant="destructive">Sold out</Badge>
            ) : hasTickets ? (
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {totalRemaining} passes left
              </span>
            ) : null}
          </div>

          <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-foreground group-hover:text-primary transition-colors">
            {event.name}
          </h3>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-primary" />
              {event.venue}
            </span>
            <span className="font-mono text-xs tabular-nums">
              {formatDateTime(event.dateTime)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/80 pt-4">
          <div>
            {!hasTickets ? (
              <span className="text-sm text-muted-foreground">
                Ticket tiers announced soon
              </span>
            ) : minPrice !== null ? (
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-muted-foreground">
                  Passes from
                </span>
                <span className="font-mono text-xl font-semibold text-foreground tabular-nums">
                  {formatPrice(minPrice)}
                </span>
              </div>
            ) : null}
          </div>
          <span className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
            Inspect passes
          </span>
        </div>
      </div>
    </Link>
  );
}

function HeroPassStage() {
  return (
    <div className="grid gap-4 sm:grid-cols-12">
      {/* Main perforated pass specimen */}
      <div className="overflow-hidden border border-border bg-card shadow-md ticket-chamfer sm:col-span-12">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#121722] px-5 py-3 text-xs text-slate-300">
          <span className="font-mono">PASS #EP-2026-841</span>
          <span className="inline-flex items-center gap-1.5 rounded bg-[#22c58b]/18 px-2 py-0.5 text-[11px] font-medium text-[#4ade80]">
            <CheckCircle2 className="h-3 w-3" />
            Ready at door
          </span>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-12 sm:items-center">
          <div className="space-y-4 sm:col-span-8">
            <div className="space-y-1">
              <p className="text-xs font-medium text-primary">
                Digital Admission Stub
              </p>
              <h2 className="font-display text-2xl font-bold text-foreground leading-tight">
                Midnight Synth Showcase
              </h2>
              <p className="text-sm text-muted-foreground">
                Civic Sound Hall · Doors 19:30 · Sat Dec 19
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs">
              <div>
                <p className="text-muted-foreground">Tier</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  GA Floor Standing
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Validation</p>
                <p className="mt-0.5 font-mono font-medium text-foreground">
                  Single-use QR code
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 p-4 sm:col-span-4">
            <QrCode className="h-20 w-20 text-foreground stroke-[1.4]" />
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              EP-841-9F2A
            </span>
          </div>
        </div>
      </div>

      {/* Door check-in validation strip */}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-xs sm:col-span-7">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-success/12 text-success">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              Check-in approved
            </p>
            <p className="text-xs text-muted-foreground">
              Duplicate scans are flagged immediately
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-medium text-success tabular-nums">
          Admitted
        </span>
      </div>

      {/* Live tier inventory strip */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4 shadow-xs sm:col-span-5">
        <div>
          <p className="text-xs text-muted-foreground">Tier control</p>
          <p className="text-sm font-semibold text-foreground">
            Early Bird &amp; VIP pools
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-primary tabular-nums">
          Live counts
        </span>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { data: session } = authClient.useSession();
  const { setRole } = useRole();
  const [featuredEvents, setFeaturedEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    eventsApi
      .list({ page: 1, offset: 0 })
      .then((res) => {
        if (!cancelled) {
          setFeaturedEvents((res.data ?? []).slice(0, 7));
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const leadEvent = featuredEvents[0];
  const secondaryEvents = featuredEvents.slice(1, 7);

  return (
    <div className="flex flex-col">
      {/* Asymmetric Split Hero */}
      <section className="relative border-b border-border bg-background blueprint-grid">
        <div
          aria-hidden="true"
          className="h-1.5 w-full gate-stripe opacity-80"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14 lg:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-5">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-foreground leading-[1.05]">
                Live events with faster door entry.
              </h1>

              <p className="max-w-[52ch] text-base sm:text-lg text-muted-foreground leading-relaxed">
                Find concerts, conferences, and workshops near you. Buy
                single-use QR passes in seconds, manage ticket tiers, and scan
                guests at the door without bottlenecks.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/events">
                  <Button size="xl" className="ticket-chamfer-sm shadow-sm">
                    <Compass className="h-5 w-5" />
                    Browse events
                  </Button>
                </Link>

                <Link
                  href={session ? "/organizer/events/new" : "/signup"}
                  onClick={() => {
                    if (session) setRole("organizer");
                  }}
                >
                  <Button variant="outline" size="xl" className="bg-card">
                    <CalendarPlus className="h-5 w-5" />
                    Host an event
                  </Button>
                </Link>
              </div>

              <dl className="grid grid-cols-3 gap-4 border-t border-border pt-5 text-xs sm:text-sm">
                <div>
                  <dt className="text-muted-foreground">Pass delivery</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    Instant QR wallet
                  </dd>
                </div>
                <div className="border-l border-border pl-4">
                  <dt className="text-muted-foreground">Door security</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    Single-use check-in
                  </dd>
                </div>
                <div className="border-l border-border pl-4">
                  <dt className="text-muted-foreground">Gate speed</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    Mobile camera scan
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <HeroPassStage />
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events */}
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              Upcoming events
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Reserve passes before sales close or tiers sell out.
            </p>
          </div>
          <Link href="/events">
            <Button variant="outline" size="sm">
              View all events
            </Button>
          </Link>
        </div>

        {loading ? (
          <EventGridSkeleton count={3} />
        ) : featuredEvents.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No events published yet"
            description="Be the first organizer to publish an event and start selling passes."
            action={
              <Link href={session ? "/organizer/events/new" : "/signup"}>
                <Button>Create first event</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-6">
            {leadEvent && <LeadEventBanner event={leadEvent} />}
            {secondaryEvents.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {secondaryEvents.map((ev) => (
                  <EventCard key={ev.id} event={ev} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Operational Lifecycle Sequence (Pass -> Setup -> Door) */}
      <section className="border-t border-border bg-muted/40 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                From checkout to door check-in
              </h2>
              <p className="max-w-[46ch] text-sm sm:text-base text-muted-foreground leading-relaxed">
                Switch workspaces anytime from your account menu depending on
                whether you are attending, running the event, or scanning at the
                entrance.
              </p>
              <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  One account across every role
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Buy tickets for Friday night, publish your own workshop
                  tomorrow, or help a friend scan guests at the door without
                  creating separate logins.
                </p>
              </div>
            </div>

            <ol className="divide-y divide-border border-y border-border bg-card rounded-xl lg:col-span-7">
              <li className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-6">
                <div className="flex items-start gap-4">
                  <span className="font-mono text-sm font-semibold text-primary pt-0.5 tabular-nums">
                    01
                  </span>
                  <div className="space-y-1.5 max-w-[48ch]">
                    <h3 className="font-display text-lg font-bold text-foreground">
                      Attendees book and store passes
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Filter upcoming events by date or venue, check out in two
                      taps, and keep scannable QR passes ready in your wallet.
                    </p>
                  </div>
                </div>
                <Link
                  href="/tickets"
                  className="shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4 sm:pt-1"
                >
                  Open ticket wallet
                </Link>
              </li>

              <li className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-6">
                <div className="flex items-start gap-4">
                  <span className="font-mono text-sm font-semibold text-primary pt-0.5 tabular-nums">
                    02
                  </span>
                  <div className="space-y-1.5 max-w-[48ch]">
                    <h3 className="font-display text-lg font-bold text-foreground">
                      Organizers configure tiers and staff
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Publish events with a guided setup flow, set Early Bird
                      and VIP ticket pools, track live revenue, and assign door
                      staff.
                    </p>
                  </div>
                </div>
                <Link
                  href="/organizer"
                  onClick={() => setRole("organizer")}
                  className="shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4 sm:pt-1"
                >
                  Open organizer desk
                </Link>
              </li>

              <li className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-6">
                <div className="flex items-start gap-4">
                  <span className="font-mono text-sm font-semibold text-primary pt-0.5 tabular-nums">
                    03
                  </span>
                  <div className="space-y-1.5 max-w-[48ch]">
                    <h3 className="font-display text-lg font-bold text-foreground">
                      Door staff validate at the gate
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Scan passes one-handed from a phone camera with instant
                      valid, already-used, or invalid alerts plus manual code
                      entry.
                    </p>
                  </div>
                </div>
                <Link
                  href="/staff/scan"
                  onClick={() => setRole("staff")}
                  className="shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4 sm:pt-1"
                >
                  Launch door scanner
                </Link>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
