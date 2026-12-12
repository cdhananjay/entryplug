import { CalendarCheck, LayoutDashboard, PlusCircle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const SIDEBAR_LINKS = [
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
    exact: false,
  },
  {
    href: "/organizer/events/new",
    label: "Create Event",
    icon: PlusCircle,
    exact: true,
  },
];

type OrganizerNavLinksProps = {
  pathname: string;
  onNavigate?: () => void;
};

export function OrganizerNavLinks({
  pathname,
  onNavigate,
}: OrganizerNavLinksProps) {
  return (
    <div className="space-y-1">
      {SIDEBAR_LINKS.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href ||
            (item.href === "/organizer/events" &&
              pathname.startsWith("/organizer/events") &&
              pathname !== "/organizer/events/new");

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-2xs"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
