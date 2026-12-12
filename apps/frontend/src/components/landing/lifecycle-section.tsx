import Link from "next/link";
import type { Role } from "@/lib/auth";

type LifecycleSectionProps = {
  onSelectRole: (role: Role) => void;
};

export function LifecycleSection({ onSelectRole }: LifecycleSectionProps) {
  return (
    <section className="border-t border-border bg-muted/40 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              From checkout to door check-in
            </h2>
            <p className="max-w-[46ch] text-sm sm:text-base text-muted-foreground leading-relaxed">
              Switch workspaces anytime from your account menu depending on
              whether you are attending, running the event, or scanning at the
              entrance.
            </p>
            <div className="rounded-xl border border-border bg-card p-5 space-y-2">
              <p className="text-sm font-semibold text-foreground">
                One account across every role
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Buy tickets for Friday night, publish your own workshop
                tomorrow, or help a friend scan guests at the door without
                creating separate logins.
              </p>
            </div>
          </div>

          <ol className="divide-y divide-border border-y border-border bg-card rounded-xl lg:col-span-7">
            <li className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-6">
              <div className="flex items-start gap-4">
                <span className="font-mono text-sm font-semibold text-primary pt-0.5 tabular-nums">
                  01
                </span>
                <div className="space-y-1.5 max-w-[48ch]">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Attendees book and store passes
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Filter upcoming events by date or venue, check out in two
                    taps, and keep scannable QR passes ready in your wallet.
                  </p>
                </div>
              </div>
              <Link
                href="/tickets"
                className="shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4 sm:pt-1"
              >
                Open ticket wallet
              </Link>
            </li>

            <li className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-6">
              <div className="flex items-start gap-4">
                <span className="font-mono text-sm font-semibold text-primary pt-0.5 tabular-nums">
                  02
                </span>
                <div className="space-y-1.5 max-w-[48ch]">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Organizers configure tiers and staff
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Publish events with a guided setup flow, set Early Bird and
                    VIP ticket pools, track live revenue, and assign door staff.
                  </p>
                </div>
              </div>
              <Link
                href="/organizer"
                onClick={() => onSelectRole("organizer")}
                className="shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4 sm:pt-1"
              >
                Open organizer desk
              </Link>
            </li>

            <li className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-6">
              <div className="flex items-start gap-4">
                <span className="font-mono text-sm font-semibold text-primary pt-0.5 tabular-nums">
                  03
                </span>
                <div className="space-y-1.5 max-w-[48ch]">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Door staff validate at the gate
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Scan passes one-handed from a phone camera with instant
                    valid, already-used, or invalid alerts plus manual code
                    entry.
                  </p>
                </div>
              </div>
              <Link
                href="/staff/scan"
                onClick={() => onSelectRole("staff")}
                className="shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4 sm:pt-1"
              >
                Launch door scanner
              </Link>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
