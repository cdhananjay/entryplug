import { Calendar, MapPin, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  formatCurrencyExact,
  formatDateTime,
  toUtcIsoString,
} from "@/lib/utils";
import type { WizardDraft } from "./types";

export function WizardStepReview({ draft }: { draft: WizardDraft }) {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">Review & Publish</h2>
        <p className="text-sm text-muted-foreground">
          Double-check your event details before making it live.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-muted/30 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge variant="default" className="mb-2">
              Ready to publish
            </Badge>
            <h3 className="font-display text-2xl font-bold">{draft.name}</h3>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground">Venue</p>
              <p className="font-medium">{draft.venue}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Calendar className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground">Event Date</p>
              <p className="font-medium">
                {formatDateTime(toUtcIsoString(draft.dateTime))}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-border pt-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Ticket Tiers ({draft.tiers.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {draft.tiers.map((t) => (
              <div
                key={t.key}
                className="flex items-center justify-between rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Ticket className="h-3.5 w-3.5 text-primary" />
                  {t.name}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {formatCurrencyExact(t.price)} · {t.totalAvailable} qty
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
