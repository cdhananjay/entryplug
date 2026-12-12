import z from "zod";

const paginatedQuery = z.object({
	page: z.coerce.number().int().min(1).default(1),
	offset: z.coerce.number().int().min(0).max(10).default(0),
});

export const getOwnedTicketsSchema = z.object({
	query: paginatedQuery,
});

export const createTicketSchema = z.object({
	params: z.object({
		id: z.uuid(),
	}),
});

export const validateTicketSchema = z.object({
	body: z.object({
		eventId: z.uuid(),
		ticketCode: z.string().length(10),
	}),
});
