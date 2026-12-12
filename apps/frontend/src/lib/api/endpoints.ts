import { request, requestPaginated } from "./client";
import type {
  CreateEventInput,
  CreateTicketTypeInput,
  Event,
  ListQuery,
  PaginatedResult,
  Ticket,
  TicketType,
  UpdateEventInput,
  UpdateTicketTypeInput,
} from "./types";

export const eventsApi = {
  list: async (query?: ListQuery): Promise<PaginatedResult<Event[]>> => {
    const res = await requestPaginated<Event[]>("/events", query);
    return {
      data: res.data ?? [],
      pagination: res.pagination,
    };
  },
  get: (id: string) => request<Event>(`/events/id/${id}`),
  getBySlug: (slug: string) =>
    request<Event>(`/events/slug/${encodeURIComponent(slug)}`),
  create: (body: CreateEventInput) =>
    request<Event>("/events", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  update: (id: string, body: UpdateEventInput) =>
    request<Event>(`/events/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: body.name,
        venue: body.venue,
      }),
    }),
  remove: (id: string) =>
    request<void>(`/events/${id}`, {
      method: "DELETE",
    }),
  adminList: async (query?: ListQuery): Promise<PaginatedResult<Event[]>> => {
    const res = await requestPaginated<Event[]>("/events/admin", query);
    return {
      data: res.data ?? [],
      pagination: res.pagination,
    };
  },
  staffList: async (query?: ListQuery): Promise<PaginatedResult<Event[]>> => {
    const res = await requestPaginated<Event[]>("/events/staff", query);
    return {
      data: (res.data ?? []).filter((item): item is Event => Boolean(item)),
      pagination: res.pagination,
    };
  },
  addStaff: (eventId: string, staffId: string) => {
    const params = new URLSearchParams({
      eventId,
      staffId,
    });
    return request<null>(`/events/staff?${params.toString()}`, {
      method: "POST",
    });
  },
};

export const ticketsApi = {
  listMine: async (query?: ListQuery): Promise<PaginatedResult<Ticket[]>> => {
    const res = await requestPaginated<Ticket[]>("/tickets", query);
    return {
      data: res.data ?? [],
      pagination: res.pagination,
    };
  },
  buy: (ticketTypeId: string) =>
    request<Ticket>(`/tickets/${ticketTypeId}`, {
      method: "POST",
    }),
  validate: (eventId: string, ticketCode: string) =>
    request<null>("/tickets", {
      method: "PATCH",
      body: JSON.stringify({
        eventId,
        ticketCode,
      }),
    }),
};

export const ticketTypesApi = {
  create: (body: CreateTicketTypeInput) =>
    request<TicketType>("/ticket-types", {
      method: "POST",
      body: JSON.stringify({
        id: body.eventId,
        name: body.name,
        price: Number(body.price),
        totalAvailable: body.totalAvailable,
        totalSold: body.totalSold ?? 0,
      }),
    }),
  update: (id: string, body: UpdateTicketTypeInput) =>
    request<TicketType>(`/ticket-types/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: body.name,
        price: Number(body.price),
      }),
    }),
};
