import { AlertTriangle, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { ScanFeedbackKind } from "@/lib/feedback";
import { cn } from "@/lib/utils";

export type ScanLogItem = {
  id: string;
  code: string;
  eventId: string;
  eventName: string;
  status: ScanFeedbackKind;
  message: string;
  scannedAt: string;
};

type ScanResultBannerProps = {
  result: ScanLogItem;
  onClear: () => void;
};

export function ScanResultBanner({ result, onClear }: ScanResultBannerProps) {
  return (
    <output
      aria-live="assertive"
      className={cn(
        "block rounded-2xl p-5 shadow-lg animate-in zoom-in-95 fade-in duration-150",
        result.status === "valid" && "bg-emerald-600 text-white",
        result.status === "already_used" && "bg-amber-500 text-amber-950",
        result.status === "invalid" && "bg-red-600 text-white",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 shrink-0">
            {result.status === "valid" && <CheckCircle2 className="h-9 w-9" />}
            {result.status === "already_used" && (
              <AlertTriangle className="h-9 w-9" />
            )}
            {result.status === "invalid" && <XCircle className="h-9 w-9" />}
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider opacity-85">
              {result.status === "valid"
                ? "Check-in approved"
                : result.status === "already_used"
                  ? "Already checked in"
                  : "Pass not recognized"}
            </p>
            <p className="font-display text-2xl font-extrabold tracking-tight">
              {result.status === "valid"
                ? "VALID — ADMIT"
                : result.status === "already_used"
                  ? "ALREADY USED"
                  : "INVALID PASS"}
            </p>
            <p className="text-sm font-medium opacity-95">{result.message}</p>
            <p className="font-mono text-xs opacity-85">
              Code: {result.code} · {result.scannedAt}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClear}
          aria-label="Clear scan result"
          className="rounded-xl bg-black/15 p-2 hover:bg-black/25 transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </output>
  );
}
