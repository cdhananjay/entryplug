import { EventCover } from "@/components/events/event-cover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WizardDraft } from "./types";

type WizardStepBasicsProps = {
  draft: WizardDraft;
  onChangeName: (name: string) => void;
};

export function WizardStepBasics({
  draft,
  onChangeName,
}: WizardStepBasicsProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">
          Give your event a memorable name
        </h2>
        <p className="text-sm text-muted-foreground">
          This appears on discovery cards, checkout, and digital QR passes.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="wizard-name">Event Name</Label>
        <Input
          id="wizard-name"
          placeholder="e.g. Midnight Synthwave Rooftop Session"
          value={draft.name}
          onChange={(e) => onChangeName(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">
          Live Cover Preview
        </p>
        <div className="overflow-hidden rounded-xl border border-border">
          <EventCover
            event={{
              id: draft.name || "preview",
              name: draft.name || "Your Event Name",
              venue: draft.venue || "Venue TBD",
              dateTime:
                draft.dateTime || new Date(Date.now() + 86400000).toISOString(),
              slug: "preview",
            }}
            compact
          />
          <div className="p-4">
            <p className="font-display font-bold text-base">
              {draft.name.trim() || "Your Event Name"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {draft.venue.trim() || "Venue location"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
