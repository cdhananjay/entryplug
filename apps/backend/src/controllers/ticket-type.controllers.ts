import { db } from "../db/client";
import { ticketType } from "../db/ticket-schema";
import { eq } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import { ApiResponse } from "../util/api-response";
import { ApiError } from "../util/api-error";
import type { ValidatedAuthRequestHandler } from "../middlewares/validate.middleware";
import type {
	createTicketTypeSchema,
	updateTicketTypeByIdSchema,
} from "../schemas/ticket-type.schemas";

export const createTicketType: ValidatedAuthRequestHandler<
	typeof createTicketTypeSchema
> = async (req, res) => {
	const body = res.locals.validated.body;
	const requestedEvent = await db.query.event.findFirst({
		where: {
			id: body.id,
		},
	});
	if (!requestedEvent)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Event not found."));
	if (requestedEvent.adminId !== req.user.id)
		return res
			.status(StatusCodes.FORBIDDEN)
			.json(
				new ApiError(
					StatusCodes.FORBIDDEN,
					"Only the event admin can create ticket types for this event.",
				),
			);
	const [createdTicketType] = await db
		.insert(ticketType)
		.values({
			eventId: body.id,
			name: body.name,
			price: String(body.price),
			totalAvailable: body.totalAvailable,
		})
		.returning();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, createdTicketType));
};

export const updateTicketTypeById: ValidatedAuthRequestHandler<
	typeof updateTicketTypeByIdSchema
> = async (req, res) => {
	const { body, params } = res.locals.validated;
	const existingTicketType = await db.query.ticketType.findFirst({
		where: {
			id: params.id,
		},
		with: {
			event: true,
		},
	});
	if (!existingTicketType) {
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Ticket type not found."));
	}
	if (existingTicketType.event?.adminId !== req.user.id) {
		return res
			.status(StatusCodes.FORBIDDEN)
			.json(
				new ApiError(
					StatusCodes.FORBIDDEN,
					"Only the event admin can edit this ticket type.",
				),
			);
	}
	const [updatedTicketType] = await db
		.update(ticketType)
		.set({
			name: body.name,
			price: String(body.price),
		})
		.where(eq(ticketType.id, params.id))
		.returning();
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, updatedTicketType));
};
