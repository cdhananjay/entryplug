"use client";

import { CalendarPlus, Compass, Ticket } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EventCard } from "@/components/events/event-card";
import { HeroPassStage } from "@/components/landing/hero-pass-stage";
import { LeadEventBanner } from "@/components/landing/lead-event-banner";
import { LifecycleSection } from "@/components/landing/lifecycle-section";
import { useRole } from "@/components/providers/role-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { EventGridSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { type Event, eventsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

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

      <LifecycleSection onSelectRole={setRole} />
    </div>
  );
}
