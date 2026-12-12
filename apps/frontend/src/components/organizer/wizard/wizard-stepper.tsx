import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { WIZARD_STEPS } from "./types";

type WizardStepperProps = {
  step: number;
  onSelectStep: (step: number) => void;
};

export function WizardStepper({ step, onSelectStep }: WizardStepperProps) {
  return (
    <nav aria-label="Event creation progress">
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {WIZARD_STEPS.map((item) => {
          const done = step > item.id;
          const current = step === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  if (item.id < step) onSelectStep(item.id);
                }}
                disabled={item.id > step}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl border p-3 text-left transition-colors",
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
                  <p className="text-xs font-semibold truncate">{item.title}</p>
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
  );
}
