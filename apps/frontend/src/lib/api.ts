export const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL as string;

export type Event = {
  id: number;
  adminId: string;
  name: string;
  dateTime: string;
  venue: string;
  salesEndDay: string;
};

export type CreateEventInput = {
  name: string;
  dateTime: string;
  venue: string;
  sales_end_day: string;
};

export type UpdateEventInput = {
  name: string;
  dateTime: string;
  venue: string;
  salesEndDay: string;
};

export type TicketType = {
  id: number;
  name: string;
  price: string;
  totalAvailable: number;
  totalSold: number;
  eventId: number;
};

export type CreateTicketTypeInput = {
  eventId: number;
  name: string;
  price: string;
  totalAvailable: number;
  totalSold?: number;
};

export type UpdateTicketTypeInput = {
  name: string;
  price: string;
};

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T | null> {
  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (res.status === 204) {
    return null;
  }

  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      if (body?.message) {
        message = body.message;
      }
    } catch {
      // ignore parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const eventsApi = {
  list: () => request<Event[]>("/event"),
  get: (id: number) => request<Event[]>(`/event/${id}`),
  create: (body: CreateEventInput) =>
    request<Event>("/event", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  update: (id: number, body: UpdateEventInput) =>
    request<Event>(`/event/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  remove: (id: number) =>
    request<void>(`/event/${id}`, {
      method: "DELETE",
      body: JSON.stringify({ id }),
    }),
  adminList: () => request<Event[]>("/event/admin"),
  staffList: () => request<Event[]>("/event/staff"),
};

export const ticketsApi = {
  getTypesByEvent: (eventId: number) =>
    request<TicketType[]>(`/ticket/${eventId}`),
  createType: (body: CreateTicketTypeInput) =>
    request<unknown>("/ticket/", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateType: (
    eventId: number,
    ticketId: number,
    body: UpdateTicketTypeInput,
  ) => {
    const params = new URLSearchParams({
      eventId: String(eventId),
      ticketId: String(ticketId),
    });
    return request<unknown>(`/ticket/?${params.toString()}`, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },
};
