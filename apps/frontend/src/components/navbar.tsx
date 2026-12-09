"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getStoredRole, removeStoredRole } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending: isLoading } = authClient.useSession();
  const [mounted, setMounted] = useState(false);

  const email = session?.user?.email ?? null;

  useEffect(() => {
    setMounted(true);
  }, []);

  const role = mounted ? getStoredRole() : null;

  const handleSignOut = async () => {
    await authClient.signOut();
    removeStoredRole();
    router.push("/");
  };

  const isManager = role === "organizer" || role === "staff";

  const navLinkClass = (href: string) =>
    cn(
      "text-sm font-medium transition-colors hover:text-foreground",
      pathname === href ? "text-foreground" : "text-muted-foreground",
    );

  if (isLoading) {
    return (
      <nav className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-semibold text-lg">
              Event Management
            </Link>
            <Link href="/events" className={navLinkClass("/events")}>
              Events
            </Link>
            <Link href="/tickets" className={navLinkClass("/tickets")}>
              Tickets
            </Link>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold text-lg">
            Event Management
          </Link>
          <Link href="/events" className={navLinkClass("/events")}>
            Events
          </Link>
          <Link href="/tickets" className={navLinkClass("/tickets")}>
            Tickets
          </Link>
          {email && isManager && (
            <Link href="/dashboard" className={navLinkClass("/dashboard")}>
              Dashboard
            </Link>
          )}
        </div>

        <div className="flex items-center gap-4">
          {email ? (
            <>
              <span className="text-sm text-muted-foreground">{email}</span>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium hover:underline"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="text-sm font-medium hover:underline"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default function Navbar() {
  return (
    <Suspense
      fallback={
        <nav className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
          <div className="container flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-6">
              <Link href="/" className="font-semibold text-lg">
                Event Management
              </Link>
              <Link
                href="/events"
                className="text-sm font-medium text-muted-foreground"
              >
                Events
              </Link>
              <Link
                href="/tickets"
                className="text-sm font-medium text-muted-foreground"
              >
                Tickets
              </Link>
            </div>
          </div>
        </nav>
      }
    >
      <NavbarContent />
    </Suspense>
  );
}
