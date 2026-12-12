"use client";

import { Info, Loader2, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/providers/toast-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { eventsApi, type User } from "@/lib/api";

type StaffManagerProps = {
  eventId: string;
  staff: User[];
  onAdded: () => Promise<void> | void;
};

export function StaffManager({ eventId, staff, onAdded }: StaffManagerProps) {
  const toast = useToast();
  const [staffId, setStaffId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = staffId.trim();
    if (!trimmed) {
      setError("Please enter the staff member's User ID.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await eventsApi.addStaff(eventId, trimmed);
      setStaffId("");
      toast.success(
        "Staff member assigned",
        "They can now scan tickets at the door.",
      );
      await onAdded();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to assign staff member";
      setError(msg);
      toast.error("Assignment failed", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-card p-5 space-y-4"
      >
        <div>
          <h4 className="font-display text-base font-bold">
            Assign Door Staff
          </h4>
          <p className="text-xs text-muted-foreground">
            Grant a team member access to scan and validate tickets for this
            event.
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-primary/8 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span>
            Ask your staff member to sign in, click their profile menu in the
            top-right navbar, and click <strong>Copy ID</strong> to share their
            User ID.
          </span>
        </div>

        {error && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="assign-staff-id">Staff User ID</Label>
            <Input
              id="assign-staff-id"
              placeholder="Enter staff user ID (e.g. usr_01HXYZ9K3M)"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="font-mono text-xs sm:text-sm"
              required
            />
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Assign staff
          </Button>
        </div>
      </form>

      {/* Assigned Staff List */}
      <div className="space-y-3">
        <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Assigned Team ({staff.length})
        </h4>

        {staff.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No door staff assigned yet"
            description="Add at least one staff member above so they can check attendees in at the venue."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {staff.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary">
                    {(
                      member.name?.[0] ??
                      member.email?.[0] ??
                      "S"
                    ).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {member.email}
                    </p>
                  </div>
                </div>
                <Badge variant="success">Door Access</Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
