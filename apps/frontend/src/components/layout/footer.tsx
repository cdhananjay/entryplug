import Link from "next/link";
import { BrandMark } from "@/components/shared/brand-mark";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/60 mt-auto pb-20 md:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 py-8 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2.5 text-foreground font-display font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-primary-foreground">
            <BrandMark className="h-3.5 w-3.5" />
          </span>
          <span>entryplug</span>
          <span className="font-sans text-xs font-normal text-muted-foreground">
            Live event ticketing and door check-in.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
          <Link
            href="/events"
            className="hover:text-foreground transition-colors"
          >
            Browse Events
          </Link>
          <Link
            href="/tickets"
            className="hover:text-foreground transition-colors"
          >
            My Tickets
          </Link>
          <Link
            href="/organizer"
            className="hover:text-foreground transition-colors"
          >
            Organizers
          </Link>
          <Link
            href="/staff/scan"
            className="hover:text-foreground transition-colors"
          >
            Door Scanner
          </Link>
        </div>
      </div>
    </footer>
  );
}
