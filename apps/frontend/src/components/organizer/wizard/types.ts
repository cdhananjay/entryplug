export type TierDraft = {
  key: string;
  name: string;
  price: string;
  totalAvailable: string;
};

export type WizardDraft = {
  name: string;
  venue: string;
  dateTime: string;
  salesEndDay: string;
  tiers: TierDraft[];
};

export const DRAFT_STORAGE_KEY = "em_event_wizard_draft";

export const EMPTY_DRAFT: WizardDraft = {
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

export const WIZARD_STEPS = [
  { id: 1, title: "Basics", description: "Event title" },
  { id: 2, title: "Date & Venue", description: "When and where" },
  { id: 3, title: "Tickets", description: "Pricing tiers" },
  { id: 4, title: "Review", description: "Publish live" },
] as const;

export function validateWizardStep(
  draft: WizardDraft,
  targetStep: number,
): string | null {
  if (targetStep === 1 && draft.name.trim().length < 2) {
    return "Please enter an event name (at least 2 characters).";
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
    if (Number.isNaN(salesEndDate.getTime()) || salesEndDate.getTime() <= now) {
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
