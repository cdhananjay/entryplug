import { type Event, eventsApi, type Ticket } from "@/lib/api";

export async function resolveEventsForTickets(
  tickets: Ticket[],
): Promise<Record<string, Event>> {
  const uniqueEventIds = Array.from(
    new Set(
      tickets
        .map((t) => t.type?.eventId)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  if (uniqueEventIds.length === 0) return {};

  const results = await Promise.allSettled(
    uniqueEventIds.map((eventId) => eventsApi.get(eventId)),
  );
  const eventsById: Record<string, Event> = {};
  for (const result of results) {
    if (result.status === "fulfilled" && result.value) {
      eventsById[result.value.id] = result.value;
    }
  }
  return eventsById;
}
