"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type Event, eventsApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

type EditEventDialogProps = {
  event: Event | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
};

export function EditEventDialog({
  event,
  onClose,
  onSaved,
}: EditEventDialogProps) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (event) {
      setName(event.name);
      setVenue(event.venue);
      setError(null);
    }
  }, [event]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    if (!name.trim() || !venue.trim()) {
      setError("Event name and venue are required.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await eventsApi.update(event.id, {
        name: name.trim(),
        venue: venue.trim(),
      });
      toast.success("Event updated", `${name.trim()} saved.`);
      await onSaved();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update event";
      setError(msg);
      toast.error("Update failed", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={Boolean(event)}
      onOpenChange={(open) => {
        if (!open && !submitting) onClose();
      }}
      title="Edit Event Details"
      description="Update the public title or venue location."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="edit-event-name">Event Name</Label>
          <Input
            id="edit-event-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-event-venue">Venue</Label>
          <Input
            id="edit-event-venue"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            required
          />
        </div>

        {event && (
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs text-muted-foreground space-y-1">
            <p>
              <strong className="text-foreground">Event Date:</strong>{" "}
              {formatDateTime(event.dateTime)}
            </p>
            <p>
              <strong className="text-foreground">Sales End:</strong>{" "}
              {formatDateTime(event.salesEndDay)}
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
