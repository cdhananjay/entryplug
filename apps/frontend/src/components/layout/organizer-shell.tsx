"use client";

import { ChevronRight, Compass, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense, useState } from "react";
import { useRole } from "@/components/providers/role-provider";
import { Button } from "@/components/ui/button";
import { OrganizerNavLinks } from "./organizer-nav-links";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

type OrganizerShellProps = {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  children: ReactNode;
};

function OrganizerShellContent({
  title,
  description,
  breadcrumbs,
  actions,
  children,
}: OrganizerShellProps) {
  const pathname = usePathname();
  const { setRole } = useRole();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
      <aside
        aria-label="Organizer sidebar"
        className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-sidebar-border bg-sidebar/50 px-4 py-6"
      >
        <div className="space-y-6">
          <div className="px-2">
            <p className="text-xs font-semibold text-primary">
              Organizer Workspace
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground">
              Events, Tiers &amp; Staff
            </p>
          </div>
          <OrganizerNavLinks pathname={pathname} />
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5 text-xs space-y-2">
          <p className="font-medium text-foreground">Public Discovery</p>
          <p className="text-muted-foreground leading-relaxed">
            Preview how attendees discover and purchase your events.
          </p>
          <Link
            href="/events"
            onClick={() => setRole("attendee")}
            className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
          >
            <Compass className="h-3.5 w-3.5" />
            View public catalog
          </Link>
        </div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close organizer menu"
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col justify-between bg-sidebar p-5 shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-bold">
                  Organizer Studio
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <OrganizerNavLinks
                pathname={pathname}
                onNavigate={() => setMobileNavOpen(false)}
              />
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="mb-4 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open organizer menu"
          >
            <Menu className="h-4 w-4" />
            Menu
          </Button>

          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground overflow-x-auto"
            >
              {breadcrumbs.map((crumb, idx) => (
                <span
                  key={`${crumb.label}-${idx}`}
                  className="flex items-center gap-1.5 whitespace-nowrap"
                >
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="hover:text-foreground transition-colors"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-foreground">
                      {crumb.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
          )}
        </div>

        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/70 pb-5">
          <div className="space-y-1 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {title}
            </h1>
            {description && (
              <p className="text-sm sm:text-base text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>

        {children}
      </main>
    </div>
  );
}

export function OrganizerShell(props: OrganizerShellProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-8">
          {props.children}
        </div>
      }
    >
      <OrganizerShellContent {...props} />
    </Suspense>
  );
}
