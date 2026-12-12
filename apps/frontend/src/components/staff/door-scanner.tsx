"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Keyboard,
  Loader2,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { useCallback, useState } from "react";
import { QrScanner } from "@/components/staff/qr-scanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type Event, ticketsApi } from "@/lib/api";
import { type ScanFeedbackKind, triggerScanFeedback } from "@/lib/feedback";
import { cn } from "@/lib/utils";

type ScanLogItem = {
  id: string;
  code: string;
  eventId: string;
  eventName: string;
  status: ScanFeedbackKind;
  message: string;
  scannedAt: string;
};

type DoorScannerProps = {
  events: Event[];
  initialEventId?: string | null;
};

function classifyError(message: string): ScanFeedbackKind {
  const lower = message.toLowerCase();
  if (lower.includes("already used")) {
    return "already_used";
  }
  return "invalid";
}

export function DoorScanner({ events, initialEventId }: DoorScannerProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    if (initialEventId && events.some((ev) => ev.id === initialEventId)) {
      return initialEventId;
    }
    return events[0]?.id ?? "";
  });

  const [manualCode, setManualCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastResult, setLastResult] = useState<ScanLogItem | null>(null);
  const [recentScans, setRecentScans] = useState<ScanLogItem[]>([]);

  const selectedEvent = events.find((ev) => ev.id === selectedEventId);

  const validateCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!selectedEventId || !code) return;

      setSubmitting(true);
      const eventName = selectedEvent?.name ?? "Event";
      const timestamp = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      try {
        await ticketsApi.validate(selectedEventId, code);
        if (soundEnabled) triggerScanFeedback("valid");
        const entry: ScanLogItem = {
          id: `${Date.now()}`,
          code,
          eventId: selectedEventId,
          eventName,
          status: "valid",
          message: "Valid pass — Guest checked in.",
          scannedAt: timestamp,
        };
        setLastResult(entry);
        setRecentScans((prev) => [entry, ...prev].slice(0, 15));
        setManualCode("");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Ticket validation failed";
        const kind = classifyError(msg);
        if (soundEnabled) triggerScanFeedback(kind);
        const entry: ScanLogItem = {
          id: `${Date.now()}`,
          code,
          eventId: selectedEventId,
          eventName,
          status: kind,
          message: msg,
          scannedAt: timestamp,
        };
        setLastResult(entry);
        setRecentScans((prev) => [entry, ...prev].slice(0, 15));
      } finally {
        setSubmitting(false);
      }
    },
    [selectedEventId, selectedEvent?.name, soundEnabled],
  );

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    validateCode(manualCode);
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 pb-24 md:pb-10">
      {/* Top Event Selector & Audio Toggle */}
      <div className="flex items-center gap-2.5">
        <div className="flex-1 min-w-0">
          <label htmlFor="scanner-event-select" className="sr-only">
            Select active event
          </label>
          <select
            id="scanner-event-select"
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setLastResult(null);
            }}
            className="h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name} — {ev.venue}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-11 w-11 shrink-0 rounded-xl"
          onClick={() => setSoundEnabled((prev) => !prev)}
          aria-label={soundEnabled ? "Mute scan sound" : "Enable scan sound"}
          title={soundEnabled ? "Sound & haptics on" : "Sound & haptics muted"}
        >
          {soundEnabled ? (
            <Volume2 className="h-5 w-5" />
          ) : (
            <VolumeX className="h-5 w-5 text-muted-foreground" />
          )}
        </Button>
      </div>

      {/* High-Visibility Scan Result Banner */}
      {lastResult && (
        <output
          aria-live="assertive"
          className={cn(
            "block rounded-3xl p-5 shadow-lg animate-in zoom-in-95 fade-in duration-150",
            lastResult.status === "valid" && "bg-emerald-600 text-white",
            lastResult.status === "already_used" &&
              "bg-amber-500 text-amber-950",
            lastResult.status === "invalid" && "bg-red-600 text-white",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 shrink-0">
                {lastResult.status === "valid" && (
                  <CheckCircle2 className="h-9 w-9" />
                )}
                {lastResult.status === "already_used" && (
                  <AlertTriangle className="h-9 w-9" />
                )}
                {lastResult.status === "invalid" && (
                  <XCircle className="h-9 w-9" />
                )}
              </div>
              <div className="space-y-1">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider opacity-85">
                  {lastResult.status === "valid"
                    ? "Check-in approved"
                    : lastResult.status === "already_used"
                      ? "Already checked in"
                      : "Pass not recognized"}
                </p>
                <p className="font-display text-2xl font-extrabold tracking-tight">
                  {lastResult.status === "valid"
                    ? "VALID — ADMIT"
                    : lastResult.status === "already_used"
                      ? "ALREADY USED"
                      : "INVALID PASS"}
                </p>
                <p className="text-sm font-medium opacity-95">
                  {lastResult.message}
                </p>
                <p className="font-mono text-xs opacity-85">
                  Code: {lastResult.code} · {lastResult.scannedAt}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLastResult(null)}
              aria-label="Clear scan result"
              className="rounded-xl bg-black/15 p-2 hover:bg-black/25 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </output>
      )}

      {/* Camera Viewfinder */}
      <QrScanner disabled={submitting} onDetected={validateCode} />

      {/* Manual Ticket ID Fallback (One-handed thumb zone) */}
      <form
        onSubmit={handleManualSubmit}
        className="rounded-2xl border border-border bg-card p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Keyboard className="h-3.5 w-3.5" />
          Manual Ticket Code Entry
        </div>
        <div className="flex gap-2">
          <Input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Enter ticket code / ID"
            aria-label="Ticket code"
            className="h-12 font-mono text-base"
            disabled={submitting}
          />
          <Button
            type="submit"
            size="xl"
            disabled={submitting || !manualCode.trim()}
            className="shrink-0"
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Check In"
            )}
          </Button>
        </div>
      </form>

      {/* Recent Scans Feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Recent Scans ({recentScans.length})
          </h2>
          {recentScans.length > 0 && (
            <button
              type="button"
              onClick={() => setRecentScans([])}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Clear history
            </button>
          )}
        </div>

        {recentScans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
            Scanned passes for this session will appear here.
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
            {recentScans.map((scan) => (
              <li
                key={scan.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <code className="font-mono font-semibold text-foreground truncate">
                      {scan.code}
                    </code>
                    <span className="text-xs text-muted-foreground">
                      {scan.scannedAt}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {scan.message}
                  </p>
                </div>

                <Badge
                  variant={
                    scan.status === "valid"
                      ? "success"
                      : scan.status === "already_used"
                        ? "warning"
                        : "destructive"
                  }
                >
                  {scan.status === "valid"
                    ? "Valid"
                    : scan.status === "already_used"
                      ? "Used"
                      : "Invalid"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
