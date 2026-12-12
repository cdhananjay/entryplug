"use client";

import { Moon, Search, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { useRole } from "@/components/providers/role-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { useToast } from "@/components/providers/toast-provider";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, type Role } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";
import { NavbarLinks } from "./navbar-links";
import { NavbarUserMenu } from "./navbar-user-menu";

function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const { role, mounted, setRole, clearRole } = useRole();
  const { resolvedTheme, toggleTheme } = useTheme();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const user = session?.user;
  const effectiveRole: Role = mounted ? role : "attendee";

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(
      trimmed ? `/events?q=${encodeURIComponent(trimmed)}` : "/events",
    );
  }

  function handleRoleSwitch(nextRole: Role) {
    setRole(nextRole);
    toast.info(`Switched to ${ROLE_LABELS[nextRole]} view`);
    if (nextRole === "organizer" && !pathname.startsWith("/organizer")) {
      router.push("/organizer");
    } else if (nextRole === "staff" && !pathname.startsWith("/staff")) {
      router.push("/staff");
    } else if (
      nextRole === "attendee" &&
      (pathname.startsWith("/organizer") ||
        pathname.startsWith("/staff") ||
        pathname.startsWith("/dashboard"))
    ) {
      router.push("/events");
    }
  }

  async function handleSignOut() {
    await authClient.signOut();
    clearRole();
    toast.info("Signed out");
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-5 shrink-0 md:min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-foreground shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-xs ticket-chamfer-sm">
              <BrandMark className="h-4 w-4" />
            </span>
            <span>entryplug</span>
          </Link>

          <NavbarLinks
            pathname={pathname}
            isSignedIn={Boolean(user)}
            effectiveRole={effectiveRole}
          />
        </div>

        <search className="hidden lg:flex flex-1 max-w-xs">
          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full items-center relative"
          >
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events or venues..."
              aria-label="Search events or venues"
              className="h-9 w-full rounded-full border border-input bg-muted/50 pl-9 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
            />
          </form>
        </search>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
            }
            title={
              resolvedTheme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
            }
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>

          {isPending ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
          ) : user ? (
            <NavbarUserMenu
              user={user}
              effectiveRole={effectiveRole}
              onRoleSwitch={handleRoleSwitch}
              onSignOut={handleSignOut}
            />
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="sm">Get started</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-40 h-16 border-b border-border bg-background/90" />
      }
    >
      <NavbarContent />
    </Suspense>
  );
}
