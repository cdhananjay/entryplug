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

export type EventsListQuery = ListQuery & {
  name?: string;
  venue?: string;
  byDate?: "asc" | "desc";
};

export type ApiFieldError = {
  field: string;
  message: string;
};

export class ApiClientError extends Error {
  statusCode: number;
  errors: ApiFieldError[];

  constructor(
    statusCode: number,
    message: string,
    errors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.errors = errors;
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
};

export type UpdateTicketTypeInput = {
  name: string;
  price: string | number;
};
