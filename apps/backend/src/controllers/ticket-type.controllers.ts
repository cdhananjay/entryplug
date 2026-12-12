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
			adminId: req.user.id,
		},
	});
	if (!requestedEvent)
		return res
			.status(StatusCodes.UNAUTHORIZED)
			.json(
				new ApiError(
					StatusCodes.UNAUTHORIZED,
					"Unauthorized to create ticket type for this event. Or event not found.",
				),
			);
	const [createdTicketType] = await db
		.insert(ticketType)
		.values({
			eventId: body.id,
			name: body.name,
			price: String(body.price),
			totalAvailable: body.totalAvailable,
			totalSold: body.totalSold,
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
	const requestedEvent = await db.query.event.findFirst({
		where: {
			ticketTypes: {
				id: params.id,
			},
			adminId: req.user.id,
		},
	});
	if (!requestedEvent) {
		return res
			.status(StatusCodes.UNAUTHORIZED)
			.json(
				new ApiError(
					StatusCodes.UNAUTHORIZED,
					"Unauthorized to edit this ticket type. Or ticket type not found.",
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
