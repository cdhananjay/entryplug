"use client";

import { ArrowLeft, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRole } from "@/components/providers/role-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { DoorScanner } from "@/components/staff/door-scanner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type Event, eventsApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

function StaffScannerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get("eventId");
  const { setRole } = useRole();
  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAssigned = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.staffList({ page: 1, offset: 0 });
      setEvents(res.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load assigned events",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRole("staff");
  }, [setRole]);

  useEffect(() => {
    if (isSessionLoading) return;
    if (!session) {
      router.replace("/login?redirect=/staff/scan");
      return;
    }
    loadAssigned();
  }, [isSessionLoading, session, router, loadAssigned]);

  if (isSessionLoading || loading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8 space-y-4">
        <Skeleton className="h-11 rounded-xl" />
        <Skeleton className="h-72 rounded-3xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:py-8 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Link
            href="/staff"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Assigned Events
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Door Scanner
          </h1>
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Couldn't load scanner"
          message={error}
          onRetry={loadAssigned}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No events assigned to you"
          description="You need to be added as door staff by an organizer before validating tickets. Copy your User ID from the top-right account menu."
          action={
            <Link href="/staff">
              <Button variant="outline">Back to Staff Hub</Button>
            </Link>
          }
        />
      ) : (
        <DoorScanner events={events} initialEventId={initialEventId} />
      )}
    </div>
  );
}

export default function StaffScanPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-4 py-8">
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      }
    >
      <StaffScannerContent />
    </Suspense>
  );
}
