"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { OrganizerShell } from "@/components/layout/organizer-shell";
import { EventWizard } from "@/components/organizer/event-wizard";
import { useRole } from "@/components/providers/role-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";

export default function NewEventPage() {
  const router = useRouter();
  const { setRole } = useRole();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    setRole("organizer");
  }, [setRole]);

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login?redirect=/organizer/events/new");
    }
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <OrganizerShell title="Create Event">
        <Skeleton className="h-96 max-w-3xl rounded-2xl" />
      </OrganizerShell>
    );
  }

  return (
    <OrganizerShell
      title="Create Event"
      description="Follow the steps below to configure your event details and initial ticket tiers."
      breadcrumbs={[
        { label: "Overview", href: "/organizer" },
        { label: "My Events", href: "/organizer/events" },
        { label: "Create Event" },
      ]}
    >
      <div className="pb-20 md:pb-8">
        <EventWizard />
      </div>
    </OrganizerShell>
  );
}
