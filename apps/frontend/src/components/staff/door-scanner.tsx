"use client";

import { Keyboard, Loader2, Volume2, VolumeX } from "lucide-react";
import { useCallback, useState } from "react";
import { QrScanner } from "@/components/staff/qr-scanner";
import { ScanHistoryList } from "@/components/staff/scan-history-list";
import {
  type ScanLogItem,
  ScanResultBanner,
} from "@/components/staff/scan-result-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type Event, ticketsApi } from "@/lib/api";
import { type ScanFeedbackKind, triggerScanFeedback } from "@/lib/feedback";

type DoorScannerProps = {
  events: Event[];
  initialEventId?: string | null;
};

function classifyError(message: string): ScanFeedbackKind {
  return message.toLowerCase().includes("already used")
    ? "already_used"
    : "invalid";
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

      {lastResult && (
        <ScanResultBanner
          result={lastResult}
          onClear={() => setLastResult(null)}
        />
      )}

      <QrScanner disabled={submitting} onDetected={validateCode} />

      <form
        onSubmit={handleManualSubmit}
        className="rounded-xl border border-border bg-card p-4 space-y-3"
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

      <ScanHistoryList scans={recentScans} onClear={() => setRecentScans([])} />
    </div>
  );
}
