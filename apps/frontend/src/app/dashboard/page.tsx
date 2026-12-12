"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { EditTicketTypeForm } from "@/components/edit-ticket-type-form";
import { QrScanner } from "@/components/qr-scanner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type Event,
  eventsApi,
  type Pagination,
  ticketsApi,
  ticketTypesApi,
} from "@/lib/api";
import { getStoredRole, type Role } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";
import {
  formatDateTime,
  formatPrice,
  getTicketAvailability,
  toDateTimeLocalValue,
  toUtcIsoString,
} from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending: isLoading } = authClient.useSession();
  const role = getStoredRole() as Role;
  const isOrganizer = role === "organizer";

  const [events, setEvents] = useState<Event[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    dateTime: string;
    venue: string;
    salesEndDay: string;
  } | null>(null);

  const [createForm, setCreateForm] = useState({
    name: "",
    dateTime: "",
    venue: "",
    salesEndDay: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const [ticketEventId, setTicketEventId] = useState<string | null>(null);
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);
  const [ticketForm, setTicketForm] = useState({
    name: "",
    price: "",
    totalAvailable: "",
  });

  const selectedTicketEvent =
    ticketEventId !== null
      ? (events.find((ev) => ev.id === ticketEventId) ?? null)
      : null;
  const ticketTypes = selectedTicketEvent?.ticketTypes ?? [];

  const [staffEventId, setStaffEventId] = useState<string | null>(null);
  const [staffUserId, setStaffUserId] = useState("");
  const selectedStaffEvent =
    staffEventId !== null
      ? (events.find((ev) => ev.id === staffEventId) ?? null)
      : null;

  const [validateEventId, setValidateEventId] = useState<string | null>(null);
  const [ticketCodeInput, setTicketCodeInput] = useState("");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = isOrganizer
        ? await eventsApi.adminList({ page, offset: 0 })
        : await eventsApi.staffList({ page, offset: 0 });
      const loadedEvents = res.data ?? [];
      setEvents(loadedEvents);
      setPagination(res.pagination);
      if (!isOrganizer) {
        setValidateEventId((prev) =>
          prev !== null && loadedEvents.some((ev) => ev.id === prev)
            ? prev
            : (loadedEvents[0]?.id ?? null),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [isOrganizer, page]);

  const refreshEvent = useCallback(async (eventId: string) => {
    const updated = await eventsApi.get(eventId);
    if (updated) {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? { ...ev, ...updated, ticketTypes: updated.ticketTypes ?? [] }
            : ev,
        ),
      );
    }
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (!session) {
      router.push("/login");
      return;
    }
    loadEvents();
  }, [isLoading, session, router, loadEvents]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await eventsApi.create({
        name: createForm.name,
        dateTime: toUtcIsoString(createForm.dateTime),
        venue: createForm.venue,
        salesEndDay: toUtcIsoString(createForm.salesEndDay),
      });
      setCreateForm({ name: "", dateTime: "", venue: "", salesEndDay: "" });
      setSuccess("Event created");
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create event");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editForm || editingId === null) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await eventsApi.update(editingId, {
        name: editForm.name,
        dateTime: toUtcIsoString(editForm.dateTime),
        venue: editForm.venue,
        salesEndDay: toUtcIsoString(editForm.salesEndDay),
      });
      setEditingId(null);
      setEditForm(null);
      setSuccess("Event updated");
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update event");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(id: string) {
    if (!window.confirm("Delete this event?")) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await eventsApi.remove(id);
      if (ticketEventId === id) {
        setTicketEventId(null);
        setEditingTicketId(null);
      }
      if (staffEventId === id) {
        setStaffEventId(null);
        setStaffUserId("");
      }
      setSuccess("Event deleted");
      if (events.length <= 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        await loadEvents();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete event");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateTicketType(e: React.FormEvent) {
    e.preventDefault();
    if (ticketEventId === null) return;

    const trimmedName = ticketForm.name.trim();
    const trimmedPrice = ticketForm.price.trim();
    const parsedPrice = Number(trimmedPrice);
    const totalAvailable = Number(ticketForm.totalAvailable);

    if (
      !trimmedName ||
      !trimmedPrice ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !Number.isInteger(totalAvailable) ||
      totalAvailable <= 0
    ) {
      setError("Please enter a valid ticket type name, price, and quantity.");
      return;
    }

    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await ticketTypesApi.create({
        eventId: ticketEventId,
        name: trimmedName,
        price: trimmedPrice,
        totalAvailable,
        totalSold: 0,
      });
      setTicketForm({ name: "", price: "", totalAvailable: "" });
      setSuccess("Ticket type created");
      await refreshEvent(ticketEventId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create ticket type",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    if (staffEventId === null) return;
    const trimmedStaffId = staffUserId.trim();
    if (!trimmedStaffId) {
      setError("Please enter a valid user ID.");
      return;
    }

    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await eventsApi.addStaff(staffEventId, trimmedStaffId);
      setStaffUserId("");
      setSuccess("Staff member added to event");
      await loadEvents();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add staff member",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const validateTicketByCode = useCallback(
    async (rawCode: string) => {
      const targetEventId = validateEventId ?? events[0]?.id ?? null;
      const trimmedTicketCode = rawCode.trim();

      if (targetEventId === null || !trimmedTicketCode) {
        setError("Please select an event and enter a valid ticket code.");
        return;
      }

      setError(null);
      setSuccess(null);
      setSubmitting(true);
      try {
        await ticketsApi.validate(targetEventId, trimmedTicketCode);
        setTicketCodeInput("");
        setSuccess(`Ticket ${trimmedTicketCode} validated`);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to validate ticket",
        );
      } finally {
        setSubmitting(false);
      }
    },
    [validateEventId, events],
  );

  async function handleValidateTicket(e: React.FormEvent) {
    e.preventDefault();
    await validateTicketByCode(ticketCodeInput);
  }

  const handleQrDetected = useCallback(
    async (code: string) => {
      setTicketCodeInput(code);
      await validateTicketByCode(code);
    },
    [validateTicketByCode],
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            {isOrganizer ? "Organizer (Admin)" : "Staff"} view
          </p>
        </div>
        {session && (
          <span className="text-xs font-medium px-2 py-1 rounded-full border border-muted-foreground/30 text-muted-foreground">
            {String(session?.user?.email ?? "")}
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-red-500 bg-red-50 p-3 text-red-700 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-md border border-green-500 bg-green-50 p-3 text-green-700 text-sm">
          {success}
        </div>
      )}

      {isOrganizer && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create event</CardTitle>
          </CardHeader>
          <form onSubmit={handleCreate}>
            <CardContent className="grid gap-4 md:grid-cols-4">
              <div className="col-span-4 md:col-span-2">
                <Label htmlFor="create-name">Name</Label>
                <Input
                  id="create-name"
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="create-dateTime">Date & time</Label>
                <Input
                  id="create-dateTime"
                  type="datetime-local"
                  value={createForm.dateTime}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, dateTime: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-4 md:col-span-2">
                <Label htmlFor="create-venue">Venue</Label>
                <Input
                  id="create-venue"
                  value={createForm.venue}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, venue: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="create-salesEndDay">Sales end day</Label>
                <Input
                  id="create-salesEndDay"
                  type="datetime-local"
                  value={createForm.salesEndDay}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      salesEndDay: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="col-span-4 md:col-span-2 flex items-end gap-2">
                <Button type="submit" disabled={submitting} className="w-full">
                  Create event
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() =>
                    setCreateForm({
                      name: "",
                      dateTime: "",
                      venue: "",
                      salesEndDay: "",
                    })
                  }
                  disabled={submitting}
                >
                  Reset
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
        {events.map((event) => (
          <Card key={event.id} className="flex flex-col h-full">
            <CardHeader>
              <CardTitle>{event.name}</CardTitle>
              <CardDescription>
                {formatDateTime(event.dateTime)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm">
                <span className="font-medium">Venue:</span> {event.venue}
              </p>
              <p className="text-sm">
                <span className="font-medium">Sales end day:</span>{" "}
                {formatDateTime(event.salesEndDay)}
              </p>
            </CardContent>
            <CardFooter className="flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/events/${event.slug}`)}
              >
                Details
              </Button>
              {isOrganizer ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTicketEventId(null);
                      setStaffEventId(null);
                      setEditingId(event.id);
                      setEditForm({
                        name: event.name,
                        dateTime: toDateTimeLocalValue(event.dateTime),
                        venue: event.venue,
                        salesEndDay: toDateTimeLocalValue(event.salesEndDay),
                      });
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingId(null);
                      setEditForm(null);
                      setStaffEventId(null);
                      setTicketEventId(event.id);
                      setEditingTicketId(null);
                      setTicketForm({
                        name: "",
                        price: "",
                        totalAvailable: "",
                      });
                    }}
                  >
                    Ticket types
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingId(null);
                      setEditForm(null);
                      setTicketEventId(null);
                      setStaffEventId(event.id);
                      setStaffUserId("");
                    }}
                  >
                    Add staff
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleRemove(event.id)}
                    disabled={submitting}
                  >
                    Delete
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setError(null);
                    setSuccess(null);
                    setValidateEventId(event.id);
                  }}
                >
                  Validate ticket
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
        {events.length === 0 && !loading && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            No events found.
          </div>
        )}
      </div>

      {pagination && (pagination.totalPages > 1 || page > 1) && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Page {pagination.page} of {Math.max(1, pagination.totalPages)} ·{" "}
            {pagination.totalItems} total
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= Math.max(1, pagination.totalPages) || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {isOrganizer && editingId !== null && editForm !== null && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Edit event</CardTitle>
          </CardHeader>
          <form onSubmit={handleUpdate}>
            <CardContent className="grid gap-4 md:grid-cols-4">
              <div className="col-span-4 md:col-span-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="edit-dateTime">Date & time</Label>
                <Input
                  id="edit-dateTime"
                  type="datetime-local"
                  value={editForm.dateTime}
                  onChange={(e) =>
                    setEditForm({ ...editForm, dateTime: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-4 md:col-span-2">
                <Label htmlFor="edit-venue">Venue</Label>
                <Input
                  id="edit-venue"
                  value={editForm.venue}
                  onChange={(e) =>
                    setEditForm({ ...editForm, venue: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="edit-salesEndDay">Sales end day</Label>
                <Input
                  id="edit-salesEndDay"
                  type="datetime-local"
                  value={editForm.salesEndDay}
                  onChange={(e) =>
                    setEditForm({ ...editForm, salesEndDay: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-4 md:col-span-2 flex items-end gap-2">
                <Button type="submit" disabled={submitting} className="w-full">
                  Save changes
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setEditForm(null);
                  }}
                  disabled={submitting}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      )}

      {isOrganizer && ticketEventId !== null && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Manage ticket types</CardTitle>
            <CardDescription>
              View, edit, or create ticket types for the selected event
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="ticket-eventId">Event</Label>
              <select
                id="ticket-eventId"
                value={ticketEventId}
                onChange={(e) => {
                  setTicketEventId(e.target.value);
                  setEditingTicketId(null);
                }}
                className="mt-1 flex h-10 w-full max-w-md rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium">Existing ticket types</h3>
              {ticketTypes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No ticket types yet for this event.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {ticketTypes.map((tt) => {
                    const { remaining, total } = getTicketAvailability(tt);
                    return (
                      <div
                        key={tt.id}
                        className="rounded-md border border-border p-3 space-y-2"
                      >
                        {editingTicketId === tt.id ? (
                          <EditTicketTypeForm
                            ticketType={tt}
                            onSaved={async () => {
                              setEditingTicketId(null);
                              setSuccess("Ticket type updated");
                              await refreshEvent(ticketEventId);
                            }}
                            onCancel={() => setEditingTicketId(null)}
                          />
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <p className="font-medium text-sm">{tt.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {formatPrice(tt.price)} · Remaining: {remaining}{" "}
                                / {total} · Sold: {tt.totalSold}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingTicketId(tt.id)}
                            >
                              Edit
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreateTicketType}
              className="border-t border-border pt-4 grid gap-4 md:grid-cols-4"
            >
              <div className="col-span-4">
                <h3 className="text-sm font-medium">Add ticket type</h3>
              </div>
              <div className="col-span-4 md:col-span-2">
                <Label htmlFor="ticket-name">Ticket type name</Label>
                <Input
                  id="ticket-name"
                  placeholder="e.g. VIP, General Admission"
                  value={ticketForm.name}
                  onChange={(e) =>
                    setTicketForm({ ...ticketForm, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="ticket-price">Price</Label>
                <Input
                  id="ticket-price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={ticketForm.price}
                  onChange={(e) =>
                    setTicketForm({ ...ticketForm, price: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <Label htmlFor="ticket-totalAvailable">Total available</Label>
                <Input
                  id="ticket-totalAvailable"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="100"
                  value={ticketForm.totalAvailable}
                  onChange={(e) =>
                    setTicketForm({
                      ...ticketForm,
                      totalAvailable: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="col-span-4 md:col-span-2 flex items-end gap-2">
                <Button type="submit" disabled={submitting} className="w-full">
                  Create ticket type
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    setTicketEventId(null);
                    setEditingTicketId(null);
                    setTicketForm({ name: "", price: "", totalAvailable: "" });
                  }}
                  disabled={submitting}
                >
                  Close
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isOrganizer && staffEventId !== null && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Add staff</CardTitle>
            <CardDescription>
              Assign a staff member to an event by their user ID
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleAddStaff}>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="staff-eventId">Event</Label>
                <select
                  id="staff-eventId"
                  value={staffEventId}
                  onChange={(e) => setStaffEventId(e.target.value)}
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="staff-userId">User ID</Label>
                <Input
                  id="staff-userId"
                  placeholder="Enter staff user ID"
                  value={staffUserId}
                  onChange={(e) => setStaffUserId(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
              <div className="flex items-end gap-2">
                <Button type="submit" disabled={submitting} className="w-full">
                  Add staff
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    setStaffEventId(null);
                    setStaffUserId("");
                  }}
                  disabled={submitting}
                >
                  Close
                </Button>
              </div>
            </CardContent>
          </form>
          {selectedStaffEvent?.staff && selectedStaffEvent.staff.length > 0 && (
            <CardContent className="border-t border-border pt-4 space-y-2">
              <h3 className="text-sm font-medium">Assigned staff</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {selectedStaffEvent.staff.map((member) => (
                  <li key={member.id}>
                    {member.name} ({member.email})
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      )}

      {!isOrganizer && events.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Validate ticket</CardTitle>
            <CardDescription>
              Validate a ticket for an assigned event by entering its ticket
              code or scanning a QR code
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleValidateTicket}
              className="grid gap-4 md:grid-cols-3"
            >
              <div>
                <Label htmlFor="validate-eventId">Event</Label>
                <select
                  id="validate-eventId"
                  value={validateEventId ?? events[0]?.id ?? ""}
                  onChange={(e) => setValidateEventId(e.target.value)}
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="validate-ticketCode">Ticket code</Label>
                <Input
                  id="validate-ticketCode"
                  type="text"
                  placeholder="Enter ticket code"
                  value={ticketCodeInput}
                  onChange={(e) => setTicketCodeInput(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={submitting} className="w-full">
                  Validate ticket
                </Button>
              </div>
            </form>
            <QrScanner disabled={submitting} onDetected={handleQrDetected} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
