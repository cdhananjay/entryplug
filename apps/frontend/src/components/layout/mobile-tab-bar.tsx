"use client";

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
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useRole } from "@/components/providers/role-provider";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

function MobileTabBarContent() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const { role, mounted } = useRole();

  const user = session?.user;
  const effectiveRole = mounted ? role : "attendee";

  const items = !user
    ? [
        { href: "/events", label: "Explore", icon: Compass, exact: false },
        { href: "/login", label: "Sign in", icon: Ticket, exact: true },
      ]
    : effectiveRole === "organizer"
      ? [
          {
            href: "/organizer",
            label: "Overview",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            href: "/organizer/events",
            label: "My Events",
            icon: CalendarCheck,
            exact: true,
          },
          {
            href: "/organizer/events/new",
            label: "Create",
            icon: PlusCircle,
            exact: true,
          },
          { href: "/events", label: "Browse", icon: Compass, exact: false },
        ]
      : effectiveRole === "staff"
        ? [
            {
              href: "/staff/scan",
              label: "Scanner",
              icon: QrCode,
              exact: false,
            },
            {
              href: "/staff",
              label: "Assigned",
              icon: UserCheck,
              exact: true,
            },
            { href: "/events", label: "Events", icon: Compass, exact: false },
          ]
        : [
            { href: "/events", label: "Explore", icon: Compass, exact: false },
            { href: "/tickets", label: "Tickets", icon: Ticket, exact: false },
            { href: "/orders", label: "Orders", icon: Receipt, exact: false },
          ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/90 bg-background/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex h-16 items-center justify-around px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-[64px] flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 transition-transform",
                  active && "scale-110",
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileTabBar() {
  return (
    <Suspense fallback={null}>
      <MobileTabBarContent />
    </Suspense>
  );
}
