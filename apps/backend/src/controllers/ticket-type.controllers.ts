import type { Response } from "express";
import type { AuthRequest } from "../types/express";
import { db } from "../db/client";
import { ticketType } from "../db/ticket-schema";
import { eq } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import { ApiResponse } from "../util/api-response";
import { ApiError } from "../util/api-error";

export async function createTicketType(req: AuthRequest, res: Response) {
	const requestedEvent = await db.query.event.findFirst({
		where: {
			id: req.body.id,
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
			eventId: req.body.eventId,
			name: req.body.name,
			price: req.body.price,
			totalAvailable: req.body.totalAvailable,
			totalSold: req.body.totalSold,
		})
		.returning();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, createdTicketType));
}

export async function updateTicketTypeById(req: AuthRequest, res: Response) {
	const [updatedTicket] = await db
		.update(ticketType)
		.set({
			name: req.body.name,
			price: req.body.price,
		})
		.where(eq(ticketType.id, String(req.query.id)))
		.returning();
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, updatedTicket));
}
