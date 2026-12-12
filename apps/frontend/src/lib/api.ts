export const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL as string;

export type ApiResponse<T> = {
  success: boolean;
  statusCode: number;
  data: T;
};

export type Pagination = {
  page: number;
  offset: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
};

export type PaginatedApiResponse<T> = ApiResponse<T> & {
  pagination: Pagination;
};

export type PaginatedResult<T> = {
  data: T;
  pagination: Pagination;
};

export type ListQuery = {
  page?: number;
  offset?: number;
};

export class ApiClientError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
  }
}

export type User = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TicketType = {
  id: string;
  name: string;
  price: string;
  totalAvailable: number;
  totalSold: number;
  eventId: string;
};

export type Event = {
  id: string;
  adminId: string;
  name: string;
  dateTime: string;
  venue: string;
  salesEndDay: string;
  slug: string;
  ticketTypes?: TicketType[];
  admin?: User;
  staff?: User[];
};

export type CreateEventInput = {
  name: string;
  dateTime: string;
  venue: string;
  salesEndDay: string;
};

export type UpdateEventInput = {
  name: string;
  dateTime?: string;
  venue: string;
  salesEndDay?: string;
};

export type Ticket = {
  id: string;
  isUsed: boolean;
  createdAt: string;
  usedAt: string | null;
  ticketTypeId: string;
  userId: string;
  code: string;
  type?: TicketType | null;
};

export type CreateTicketTypeInput = {
  eventId: string;
  name: string;
  price: string | number;
  totalAvailable: number;
  totalSold?: number;
};

export type UpdateTicketTypeInput = {
  name: string;
  price: string | number;
};

/** Formats backend Zod validation arrays into readable user-facing text. */
function formatErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("[")) return trimmed;
  try {
    const parsed = JSON.parse(trimmed) as Array<{
      field?: string;
      message?: string;
    }>;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .map((issue) => {
          const cleanField = issue.field
            ?.replace(/^(body|query|params)\./, "")
            .trim();
          return cleanField
            ? `${cleanField}: ${issue.message ?? "Invalid value"}`
            : (issue.message ?? "Invalid value");
        })
        .join(" · ");
    }
  } catch {
    // Fall back to raw message.
  }
  return trimmed;
}

async function requestRaw<T>(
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

  const text = await res.text();

  if (!res.ok) {
    let message = res.statusText || `Request failed (${res.status})`;
    let statusCode = res.status;
    if (text) {
      try {
        const body = JSON.parse(text);
        if (typeof body?.statusCode === "number") {
          statusCode = body.statusCode;
        }
        if (body?.message) {
          message = formatErrorMessage(String(body.message));
        }
      } catch {
        // ignore parse error
      }
    }
    throw new ApiClientError(statusCode, message);
  }

  if (!text) {
    return null;
  }

  const body = JSON.parse(text) as
    | T
    | { success?: boolean; statusCode?: number; message?: string };
  if (
    body &&
    typeof body === "object" &&
    "success" in body &&
    body.success === false
  ) {
    throw new ApiClientError(
      typeof body.statusCode === "number" ? body.statusCode : res.status,
      typeof body.message === "string"
        ? formatErrorMessage(body.message)
        : "Request failed",
    );
  }

  return body as T;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T | null> {
  const body = await requestRaw<ApiResponse<T>>(path, options);
  if (body === null) {
    return null;
  }
  return body.data ?? null;
}

async function requestPaginated<T>(
  path: string,
  query: ListQuery = {},
  options: RequestInit = {},
): Promise<PaginatedResult<T | null>> {
  const page = query.page ?? 1;
  const offset = query.offset ?? 0;
  const params = new URLSearchParams({
    page: String(page),
    offset: String(offset),
  });
  const body = await requestRaw<PaginatedApiResponse<T>>(
    `${path}?${params.toString()}`,
    options,
  );
  return {
    data: body?.data ?? null,
    pagination: body?.pagination ?? {
      page,
      offset,
      pageSize: 10,
      totalPages: 0,
      totalItems: 0,
    },
  };
}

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
