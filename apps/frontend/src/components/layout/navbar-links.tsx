import {
  CalendarCheck,
  Compass,
  LayoutDashboard,
  PlusCircle,
  QrCode,
  Receipt,
  Ticket,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import type { Role } from "@/lib/auth";
import { cn } from "@/lib/utils";

type NavbarLinksProps = {
  pathname: string;
  isSignedIn: boolean;
  effectiveRole: Role;
};

export function NavbarLinks({
  pathname,
  isSignedIn,
  effectiveRole,
}: NavbarLinksProps) {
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
    <nav
      aria-label="Primary navigation"
      className="hidden md:flex items-center gap-1"
    >
      <Link href="/events" className={navLinkClass("/events")}>
        <Compass className="h-4 w-4" />
        Browse Events
      </Link>

      {isSignedIn && effectiveRole === "attendee" && (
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

      {isSignedIn && effectiveRole === "organizer" && (
        <>
          <Link href="/organizer" className={navLinkClass("/organizer", true)}>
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

      {isSignedIn && effectiveRole === "staff" && (
        <>
          <Link href="/staff/scan" className={navLinkClass("/staff/scan")}>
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
  );
}
