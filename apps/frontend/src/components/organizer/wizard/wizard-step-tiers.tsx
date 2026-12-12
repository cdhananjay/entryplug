import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TierDraft } from "./types";

type WizardStepTiersProps = {
  tiers: TierDraft[];
  onAddTier: () => void;
  onRemoveTier: (key: string) => void;
  onUpdateTier: (key: string, field: keyof TierDraft, value: string) => void;
};

export function WizardStepTiers({
  tiers,
  onAddTier,
  onRemoveTier,
  onUpdateTier,
}: WizardStepTiersProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold">
            Configure Ticket Tiers
          </h2>
          <p className="text-sm text-muted-foreground">
            Create one or more ticket options (e.g. Early Bird, General, VIP).
            You can add or update tiers later too.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onAddTier}>
          <Plus className="h-4 w-4" />
          Add tier
        </Button>
      </div>

      <div className="space-y-3">
        {tiers.map((tier, idx) => (
          <div
            key={tier.key}
            className="rounded-xl border border-border bg-muted/30 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Tier {idx + 1}
              </span>
              {tiers.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onRemoveTier(tier.key)}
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
                    onUpdateTier(tier.key, "name", e.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`tier-price-${tier.key}`}>Price ($)</Label>
                <Input
                  id={`tier-price-${tier.key}`}
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="25.00"
                  value={tier.price}
                  onChange={(e) =>
                    onUpdateTier(tier.key, "price", e.target.value)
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
                    onUpdateTier(tier.key, "totalAvailable", e.target.value)
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
