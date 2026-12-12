"use client";

import {
  CalendarCheck,
  Check,
  ChevronDown,
  Compass,
  Copy,
  LayoutDashboard,
  LogOut,
  Moon,
  PlusCircle,
  QrCode,
  Receipt,
  Search,
  Sun,
  Ticket,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRole } from "@/components/providers/role-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { useToast } from "@/components/providers/toast-provider";
import { BrandMark } from "@/components/shared/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, type Role } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ROLE_ICONS: Record<Role, typeof Ticket> = {
  attendee: Ticket,
  organizer: LayoutDashboard,
  staff: QrCode,
};

function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const { role, mounted, setRole, clearRole } = useRole();
  const { resolvedTheme, toggleTheme } = useTheme();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const user = session?.user;
  const effectiveRole: Role = mounted ? role : "attendee";

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/events?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/events");
    }
  }

  function handleRoleSwitch(nextRole: Role) {
    setRole(nextRole);
    setMenuOpen(false);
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

  async function handleCopyUserId() {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      toast.success(
        "User ID copied",
        "Share this ID with an organizer to join event staff.",
      );
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error("Could not copy ID");
    }
  }

  async function handleSignOut() {
    setMenuOpen(false);
    await authClient.signOut();
    clearRole();
    toast.info("Signed out");
    router.push("/");
  }

  const navLinkClass = (href: string, exact = false) => {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return cn(
      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap",
      active
        ? "bg-primary/10 text-primary"
        : "text-muted-foreground hover:bg-accent hover:text-foreground",
    );
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Logo + Role-aware primary links */}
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

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            <Link href="/events" className={navLinkClass("/events")}>
              <Compass className="h-4 w-4" />
              Browse Events
            </Link>

            {user && effectiveRole === "attendee" && (
              <>
                <Link href="/tickets" className={navLinkClass("/tickets")}>
                  <Ticket className="h-4 w-4" />
                  My Tickets
                </Link>
                <Link href="/orders" className={navLinkClass("/orders")}>
                  <Receipt className="h-4 w-4" />
                  Orders
                </Link>
              </>
            )}

            {user && effectiveRole === "organizer" && (
              <>
                <Link
                  href="/organizer"
                  className={navLinkClass("/organizer", true)}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  href="/organizer/events"
                  className={navLinkClass("/organizer/events", true)}
                >
                  <CalendarCheck className="h-4 w-4" />
                  My Events
                </Link>
                <Link
                  href="/organizer/events/new"
                  className={navLinkClass("/organizer/events/new", true)}
                >
                  <PlusCircle className="h-4 w-4" />
                  Create Event
                </Link>
              </>
            )}

            {user && effectiveRole === "staff" && (
              <>
                <Link
                  href="/staff/scan"
                  className={navLinkClass("/staff/scan")}
                >
                  <QrCode className="h-4 w-4" />
                  Scan Tickets
                </Link>
                <Link href="/staff" className={navLinkClass("/staff", true)}>
                  <UserCheck className="h-4 w-4" />
                  Assigned Events
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Center/Right: Search bar */}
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

        {/* Right: Role Switcher, Theme Toggle & User Menu */}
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
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card pl-1.5 pr-2.5 py-1 text-sm font-medium shadow-xs hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                  {(user.name?.[0] ?? user.email?.[0] ?? "U").toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.name || user.email}
                </span>
                <Badge
                  variant="secondary"
                  className="hidden sm:inline-flex text-[11px] px-2 py-0"
                >
                  {ROLE_LABELS[effectiveRole]}
                </Badge>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 origin-top-right rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="px-3 py-2.5 border-b border-border/70">
                    <p className="text-sm font-semibold truncate">
                      {user.name || "Account"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user.email}
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyUserId}
                      className="mt-2 flex w-full items-center justify-between gap-2 rounded-lg bg-muted/70 px-2.5 py-1.5 text-left text-[11px] text-muted-foreground hover:bg-muted transition-colors"
                    >
                      <span className="truncate font-mono">ID: {user.id}</span>
                      {copiedId ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-success" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                      )}
                    </button>
                  </div>

                  {/* Role / Context Switcher */}
                  <div className="py-2 border-b border-border/70">
                    <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Switch Workspace
                    </p>
                    <div className="space-y-0.5">
                      {(["attendee", "organizer", "staff"] as Role[]).map(
                        (r) => {
                          const Icon = ROLE_ICONS[r];
                          const isActive = effectiveRole === r;
                          return (
                            <button
                              key={r}
                              type="button"
                              role="menuitemradio"
                              aria-checked={isActive}
                              onClick={() => handleRoleSwitch(r)}
                              className={cn(
                                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors",
                                isActive
                                  ? "bg-primary/10 font-medium text-primary"
                                  : "hover:bg-accent text-foreground",
                              )}
                            >
                              <span className="flex items-center gap-2.5">
                                <Icon className="h-4 w-4" />
                                {ROLE_LABELS[r]}
                              </span>
                              {isActive && <Check className="h-4 w-4" />}
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>

                  <div className="pt-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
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
