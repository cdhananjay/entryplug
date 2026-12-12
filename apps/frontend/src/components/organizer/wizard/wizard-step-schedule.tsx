import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WizardDraft } from "./types";

type WizardStepScheduleProps = {
  draft: WizardDraft;
  onUpdate: (patch: Partial<WizardDraft>) => void;
};

export function WizardStepSchedule({
  draft,
  onUpdate,
}: WizardStepScheduleProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">
          When and where is it happening?
        </h2>
        <p className="text-sm text-muted-foreground">
          Times are saved in UTC from your local timezone.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="wizard-venue">Venue / Location</Label>
        <Input
          id="wizard-venue"
          placeholder="e.g. Elsewhere Rooftop, Brooklyn NY"
          value={draft.venue}
          onChange={(e) => onUpdate({ venue: e.target.value })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="wizard-dateTime">Event Start Date & Time</Label>
          <Input
            id="wizard-dateTime"
            type="datetime-local"
            value={draft.dateTime}
            onChange={(e) =>
              onUpdate({
                dateTime: e.target.value,
                salesEndDay: draft.salesEndDay || e.target.value,
              })
            }
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="wizard-salesEndDay">
            Ticket Sales Close Date & Time
          </Label>
          <Input
            id="wizard-salesEndDay"
            type="datetime-local"
            value={draft.salesEndDay}
            onChange={(e) => onUpdate({ salesEndDay: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
