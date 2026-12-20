import z from "zod";

export const createTicketTypeSchema = z.object({
	body: z.object({
		id: z.uuid(),
		name: z.string().min(1),
		price: z.coerce.number().positive(),
		totalAvailable: z.int().nonnegative(),
	}),
});

export const updateTicketTypeByIdSchema = z.object({
	params: z.object({
		id: z.uuid(),
	}),
	body: z.object({
		name: z.string().min(1),
		price: z.coerce.number().positive(),
	}),
});
