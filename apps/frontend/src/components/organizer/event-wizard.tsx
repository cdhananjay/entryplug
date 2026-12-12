"use client";

import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Loader2,
  MapPin,
  Plus,
  Rocket,
  RotateCcw,
  Ticket,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EventCover } from "@/components/events/event-cover";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { eventsApi, ticketTypesApi } from "@/lib/api";
import {
  cn,
  formatCurrencyExact,
  formatDateTime,
  toUtcIsoString,
} from "@/lib/utils";

const DRAFT_STORAGE_KEY = "em_event_wizard_draft";

type TierDraft = {
  key: string;
  name: string;
  price: string;
  totalAvailable: string;
};

type WizardDraft = {
  name: string;
  venue: string;
  dateTime: string;
  salesEndDay: string;
  tiers: TierDraft[];
};

const EMPTY_DRAFT: WizardDraft = {
  name: "",
  venue: "",
  dateTime: "",
  salesEndDay: "",
  tiers: [
    {
      key: "tier-1",
      name: "General Admission",
      price: "25.00",
      totalAvailable: "100",
    },
  ],
};

const STEPS = [
  { id: 1, title: "Basics", description: "Event title" },
  { id: 2, title: "Date & Venue", description: "When and where" },
  { id: 3, title: "Tickets", description: "Pricing tiers" },
  { id: 4, title: "Review", description: "Publish live" },
] as const;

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

  function validateStep(targetStep: number): string | null {
    if (targetStep === 1) {
      if (draft.name.trim().length < 2) {
        return "Please enter an event name (at least 2 characters).";
      }
    }

    if (targetStep === 2) {
      if (!draft.venue.trim()) {
        return "Please enter the event venue or address.";
      }
      if (!draft.dateTime) {
        return "Please choose an event date and time.";
      }
      if (!draft.salesEndDay) {
        return "Please choose when ticket sales close.";
      }
      const eventDate = new Date(draft.dateTime);
      const salesEndDate = new Date(draft.salesEndDay);
      const now = Date.now();
      if (Number.isNaN(eventDate.getTime()) || eventDate.getTime() <= now) {
        return "Event date & time must be in the future.";
      }
      if (
        Number.isNaN(salesEndDate.getTime()) ||
        salesEndDate.getTime() <= now
      ) {
        return "Sales end date & time must be in the future.";
      }
      if (salesEndDate.getTime() > eventDate.getTime()) {
        return "Sales end time must be on or before the event start time.";
      }
    }

    if (targetStep === 3) {
      for (let i = 0; i < draft.tiers.length; i++) {
        const tier = draft.tiers[i];
        const price = Number(tier.price);
        const qty = Number(tier.totalAvailable);
        if (!tier.name.trim()) {
          return `Ticket tier #${i + 1} needs a name.`;
        }
        if (!Number.isFinite(price) || price <= 0) {
          return `Ticket tier "${tier.name || `#${i + 1}`}" needs a price greater than $0.`;
        }
        if (!Number.isInteger(qty) || qty <= 0) {
          return `Ticket tier "${tier.name || `#${i + 1}`}" needs at least 1 available ticket.`;
        }
      }
    }

    return null;
  }

  function handleNext() {
    const err = validateStep(step);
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
      const err = validateStep(s);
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

      {/* Stepper */}
      <nav aria-label="Event creation progress">
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((item) => {
            const done = step > item.id;
            const current = step === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (item.id < step) {
                      setStepError(null);
                      setStep(item.id);
                    }
                  }}
                  disabled={item.id > step}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border p-3 text-left transition-all",
                    current
                      ? "border-primary bg-primary/8 ring-1 ring-primary/25"
                      : done
                        ? "border-success/35 bg-success/8 hover:bg-success/12"
                        : "border-border bg-card opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      done
                        ? "bg-success text-success-foreground"
                        : current
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : item.id}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {item.description}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Card Body */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-xs space-y-6">
        {stepError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            {stepError}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold">
                Give your event a memorable name
              </h2>
              <p className="text-sm text-muted-foreground">
                This appears on discovery cards, checkout, and digital QR
                passes.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="wizard-name">Event Name</Label>
              <Input
                id="wizard-name"
                placeholder="e.g. Midnight Synthwave Rooftop Session"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Live Cover Preview
              </p>
              <div className="overflow-hidden rounded-2xl border border-border">
                <EventCover
                  event={{
                    id: draft.name || "preview",
                    name: draft.name || "Your Event Name",
                    venue: draft.venue || "Venue TBD",
                    dateTime:
                      draft.dateTime ||
                      new Date(Date.now() + 86400000).toISOString(),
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
        )}

        {step === 2 && (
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
                onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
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
                    setDraft({
                      ...draft,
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
                  onChange={(e) =>
                    setDraft({ ...draft, salesEndDay: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold">
                  Configure Ticket Tiers
                </h2>
                <p className="text-sm text-muted-foreground">
                  Create one or more ticket options (e.g. Early Bird, General,
                  VIP). You can add or update tiers later too.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddTier}
              >
                <Plus className="h-4 w-4" />
                Add tier
              </Button>
            </div>

            <div className="space-y-3">
              {draft.tiers.map((tier, idx) => (
                <div
                  key={tier.key}
                  className="rounded-xl border border-border bg-muted/30 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Tier {idx + 1}
                    </span>
                    {draft.tiers.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleRemoveTier(tier.key)}
                        aria-label={`Remove tier ${idx + 1}`}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor={`tier-name-${tier.key}`}>Tier Name</Label>
                      <Input
                        id={`tier-name-${tier.key}`}
                        placeholder="General Admission"
                        value={tier.name}
                        onChange={(e) =>
                          updateTier(tier.key, "name", e.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`tier-price-${tier.key}`}>
                        Price ($)
                      </Label>
                      <Input
                        id={`tier-price-${tier.key}`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="25.00"
                        value={tier.price}
                        onChange={(e) =>
                          updateTier(tier.key, "price", e.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`tier-qty-${tier.key}`}>Quantity</Label>
                      <Input
                        id={`tier-qty-${tier.key}`}
                        type="number"
                        min="1"
                        step="1"
                        placeholder="100"
                        value={tier.totalAvailable}
                        onChange={(e) =>
                          updateTier(tier.key, "totalAvailable", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold">
                Review & Publish
              </h2>
              <p className="text-sm text-muted-foreground">
                Double-check your event details before making it live.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-muted/30 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Badge variant="default" className="mb-2">
                    Ready to publish
                  </Badge>
                  <h3 className="font-display text-2xl font-bold">
                    {draft.name}
                  </h3>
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
                      className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm"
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
        )}

        {/* Navigation Buttons */}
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
