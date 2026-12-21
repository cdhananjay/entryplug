import z from "zod";

const paginatedQuery = z.object({
	page: z.coerce.number().int().min(1).default(1),
	offset: z.coerce.number().int().min(0).max(9).default(0),
});

export const getAllEventsSchema = z.object({
	query: paginatedQuery.extend({
		name: z.string().optional(),
		venue: z.string().optional(),
		byDate: z.enum(["asc", "desc"]).optional(),
	}),
});

export const getEventByIdSchema = z.object({
	params: z.object({
		id: z.uuid(),
	}),
});

export const getEventBySlugSchema = z.object({
	params: z.object({
		slug: z.string().min(1),
	}),
});

export const getOwnedEventsSchema = z.object({
	query: paginatedQuery,
});

export const getStaffedEventsSchema = z.object({
	query: paginatedQuery,
});

export const createEventSchema = z.object({
	body: z.object({
		name: z.string().min(1),
		venue: z.string().min(1),
		dateTime: z.coerce.date(),
		salesEndDay: z.coerce.date(),
	}),
});

export const addStaffToEventSchema = z.object({
	query: z.object({
		eventId: z.uuid(),
		staffId: z.string().min(1),
	}),
});

export const updateEventByIdSchema = z.object({
	params: z.object({
		id: z.uuid(),
	}),
	body: z.object({
		name: z.string().min(1),
		venue: z.string().min(1),
	}),
});

export const deleteEventByIdSchema = z.object({
	params: z.object({
		id: z.uuid(),
	}),
});
