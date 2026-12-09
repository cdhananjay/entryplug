import type { Request, Response } from "express";
import { db } from "../db/client";
import { ticket, ticketType } from "../db/ticket-schema";
import { StatusCodes } from "http-status-codes";
import { event, eventStaff } from "../db/event-schema";
import { and, eq } from "drizzle-orm";
import type { AuthRequest } from "../types/express";
import { ApiResponse } from "../util/api-response";
import { ApiError } from "../util/api-error";

export async function getTicketTypesByEventId(req: Request, res: Response) {
	const ticketTypes = await db
		.select()
		.from(ticketType)
		.where(eq(ticketType.eventId, Number(req.params.id)));
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, ticketTypes));
}

export async function createTicketType(req: AuthRequest, res: Response) {
	const [requestedEvent] = await db
		.select()
		.from(event)
		.where(and(eq(event.id, req.body.eventId), eq(event.adminId, req.user.id)));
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

export async function createTicket(req: AuthRequest, res: Response) {
	const [requestedTicketType] = await db
		.select()
		.from(ticketType)
		.where(eq(ticketType.id, Number(req.params.id)));
	if (!requestedTicketType)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Ticket type not found."));
	const [requestedEvent] = await db
		.select()
		.from(event)
		.where(eq(event.id, requestedTicketType.eventId));
	if (
		requestedEvent &&
		requestedEvent.salesEndDay.valueOf() > Date.now().valueOf()
	) {
		return res
			.status(StatusCodes.BAD_GATEWAY)
			.json(
				new ApiError(
					StatusCodes.BAD_REQUEST,
					"Sales end day has passed for the requested event.",
				),
			);
	}
	if (requestedTicketType.totalAvailable === 0)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(
				new ApiError(
					StatusCodes.NOT_FOUND,
					"All tickets of this type are sold.",
				),
			);
	await db.update(ticketType).set({
		totalAvailable: requestedTicketType.totalAvailable - 1,
		totalSold: requestedTicketType.totalSold + 1,
	});
	const [createdTicket] = await db
		.insert(ticket)
		.values({
			ticketTypeId: Number(req.params.id),
			userId: req.user.id,
		})
		.returning();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, createdTicket));
}

export async function updateTicketTypeByEventIdNTicketId(
	req: AuthRequest,
	res: Response,
) {
	const { eventId, ticketId } = req.query;
	const [requestedEvent] = await db
		.select()
		.from(event)
		.where(and(eq(event.id, Number(eventId)), eq(event.adminId, req.user.id)));
	if (!requestedEvent)
		return res
			.status(StatusCodes.UNAUTHORIZED)
			.json(
				new ApiError(
					StatusCodes.UNAUTHORIZED,
					"Unauthorized to update this ticket type. Or event not found.",
				),
			);
	const [updatedTicket] = await db
		.update(ticketType)
		.set({
			name: req.body.name,
			price: req.body.price,
		})
		.where(eq(ticketType.id, Number(ticketId)))
		.returning();
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, updatedTicket));
}

export async function validateTicket(req: AuthRequest, res: Response) {
	const { eventId, ticketId } = req.query;
	const [requestedEvent] = await db
		.select()
		.from(eventStaff)
		.where(
			and(
				eq(eventStaff.eventId, Number(eventId)),
				eq(eventStaff.userId, req.user.id),
			),
		);
	if (!requestedEvent)
		return res
			.status(StatusCodes.UNAUTHORIZED)
			.json(
				new ApiError(
					StatusCodes.UNAUTHORIZED,
					"Unauthorized to validate tickets for event with given event id. Or event not found.",
				),
			);
	const [requestedTicket] = await db
		.select()
		.from(ticket)
		.where(eq(ticket.id, Number(ticketId)));
	if (!requestedTicket)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Ticket not found."));
	if (requestedTicket.isUsed)
		return res
			.status(StatusCodes.BAD_REQUEST)
			.json(
				new ApiError(
					StatusCodes.BAD_REQUEST,
					`Ticket already used on ${requestedTicket.usedAt?.toString()}`,
				),
			);
	await db
		.update(ticket)
		.set({
			isUsed: true,
			usedAt: new Date(),
		})
		.where(eq(ticket.id, Number(ticketId)));
	return res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK));
}
