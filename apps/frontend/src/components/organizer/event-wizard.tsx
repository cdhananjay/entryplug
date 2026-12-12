"use client";

import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Rocket,
  RotateCcw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { eventsApi, ticketTypesApi } from "@/lib/api";
import { toUtcIsoString } from "@/lib/utils";
import {
  DRAFT_STORAGE_KEY,
  EMPTY_DRAFT,
  type TierDraft,
  validateWizardStep,
  type WizardDraft,
} from "./wizard/types";
import { WizardStepBasics } from "./wizard/wizard-step-basics";
import { WizardStepReview } from "./wizard/wizard-step-review";
import { WizardStepSchedule } from "./wizard/wizard-step-schedule";
import { WizardStepTiers } from "./wizard/wizard-step-tiers";
import { WizardStepper } from "./wizard/wizard-stepper";

export function EventWizard() {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState<number>(1);
  const [draft, setDraft] = useState<WizardDraft>(EMPTY_DRAFT);
  const [draftRestored, setDraftRestored] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<WizardDraft>;
        if (
          parsed &&
          (parsed.name || parsed.venue || parsed.dateTime || parsed.salesEndDay)
        ) {
          setDraft({
            name: parsed.name ?? "",
            venue: parsed.venue ?? "",
            dateTime: parsed.dateTime ?? "",
            salesEndDay: parsed.salesEndDay ?? "",
            tiers:
              Array.isArray(parsed.tiers) && parsed.tiers.length > 0
                ? parsed.tiers
                : EMPTY_DRAFT.tiers,
          });
          setDraftRestored(true);
        }
      }
    } catch {
      // ignore invalid draft
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota
    }
  }, [draft]);

  function clearDraft() {
    setDraft(EMPTY_DRAFT);
    setDraftRestored(false);
    setStep(1);
    setStepError(null);
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    toast.info("Draft cleared");
  }

  function handleNext() {
    const err = validateWizardStep(draft, step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStep((s) => Math.min(4, s + 1));
  }

  function handleAddTier() {
    setDraft((prev) => ({
      ...prev,
      tiers: [
        ...prev.tiers,
        {
          key: `tier-${Date.now()}`,
          name: "",
          price: "50.00",
          totalAvailable: "50",
        },
      ],
    }));
  }

  function handleRemoveTier(key: string) {
    setDraft((prev) => ({
      ...prev,
      tiers: prev.tiers.filter((t) => t.key !== key),
    }));
  }

  function updateTier(key: string, field: keyof TierDraft, value: string) {
    setDraft((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t) =>
        t.key === key ? { ...t, [field]: value } : t,
      ),
    }));
  }

  async function handlePublish() {
    for (const s of [1, 2, 3]) {
      const err = validateWizardStep(draft, s);
      if (err) {
        setStep(s);
        setStepError(err);
        return;
      }
    }

    setStepError(null);
    setSubmitting(true);
    try {
      const created = await eventsApi.create({
        name: draft.name.trim(),
        venue: draft.venue.trim(),
        dateTime: toUtcIsoString(draft.dateTime),
        salesEndDay: toUtcIsoString(draft.salesEndDay),
      });

      if (!created) {
        throw new Error("Event creation returned no data.");
      }

      let failedTiers = 0;
      for (const tier of draft.tiers) {
        try {
          await ticketTypesApi.create({
            eventId: created.id,
            name: tier.name.trim(),
            price: Number(tier.price),
            totalAvailable: Number(tier.totalAvailable),
            totalSold: 0,
          });
        } catch {
          failedTiers += 1;
        }
      }

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      if (failedTiers > 0) {
        toast.warning(
          "Event published with partial tiers",
          `${failedTiers} ticket tier(s) couldn't be created. You can add them now.`,
        );
      } else {
        toast.success(
          "Event published!",
          `${created.name} is live with ${draft.tiers.length} ticket tier(s).`,
        );
      }
      router.push(`/organizer/events/${created.id}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to publish event";
      setStepError(msg);
      toast.error("Publish failed", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {draftRestored && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/8 px-4 py-2.5 text-xs sm:text-sm">
          <span className="flex items-center gap-2 text-foreground">
            <RotateCcw className="h-4 w-4 text-primary" />
            Saved draft restored automatically.
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearDraft}
            className="h-7 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Start fresh
          </Button>
        </div>
      )}

      <WizardStepper
        step={step}
        onSelectStep={(nextStep) => {
          setStepError(null);
          setStep(nextStep);
        }}
      />

      <div className="rounded-xl border border-border bg-card p-5 sm:p-7 shadow-xs space-y-6">
        {stepError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            {stepError}
          </div>
        )}

        {step === 1 && (
          <WizardStepBasics
            draft={draft}
            onChangeName={(name) => setDraft({ ...draft, name })}
          />
        )}
        {step === 2 && (
          <WizardStepSchedule
            draft={draft}
            onUpdate={(patch) => setDraft({ ...draft, ...patch })}
          />
        )}
        {step === 3 && (
          <WizardStepTiers
            tiers={draft.tiers}
            onAddTier={handleAddTier}
            onRemoveTier={handleRemoveTier}
            onUpdateTier={updateTier}
          />
        )}
        {step === 4 && <WizardStepReview draft={draft} />}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setStepError(null);
              setStep((s) => Math.max(1, s - 1));
            }}
            disabled={step === 1 || submitting}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {step < 4 ? (
            <Button type="button" onClick={handleNext}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              disabled={submitting}
              onClick={handlePublish}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Rocket className="h-4 w-4" />
                  Publish Event
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
