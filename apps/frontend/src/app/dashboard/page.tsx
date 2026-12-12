"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useRole } from "@/components/providers/role-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";

/**
 * Preserves compatibility with /dashboard bookmarks by routing cleanly
 * into the active role's dedicated workspace.
 */
export default function DashboardRedirectPage() {
  const router = useRouter();
  const { role, mounted } = useRole();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending || !mounted) return;
    if (!session) {
      router.replace("/login?redirect=/dashboard");
      return;
    }
    if (role === "organizer") {
      router.replace("/organizer");
    } else if (role === "staff") {
      router.replace("/staff");
    } else {
      router.replace("/tickets");
    }
  }, [isPending, mounted, session, role, router]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 space-y-4">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-48 w-full rounded-2xl" />
    </div>
  );
}
