import type { Response } from "express";
import { db } from "../db/client";
import { ticket, ticketType } from "../db/ticket-schema";
import { StatusCodes } from "http-status-codes";
import { and, eq } from "drizzle-orm";
import type { AuthRequest } from "../types/express";
import { ApiResponse, PaginatedApiResponse } from "../util/api-response";
import { ApiError } from "../util/api-error";
import { nanoid } from "nanoid";
import { eventStaff } from "../db/event-schema";

export async function getOwnedTickets(req: AuthRequest, res: Response) {
	const { page, offset } = req.query;
	const totalTickets = await db.$count(ticket, eq(ticket.userId, req.user.id));
	const totalPages = Math.ceil(totalTickets / 10);
	const requestedTickets = await db.query.ticket.findMany({
		where: {
			owner: {
				id: req.user.id,
			},
		},
		with: {
			type: true,
		},
		offset: (Number(page) - 1) * 10 + Number(offset),
		limit: 10,
	});
	return res.status(StatusCodes.OK).json(
		new PaginatedApiResponse(
			StatusCodes.OK,
			{
				totalPages: totalPages,
				offset: Number(offset),
				page: Number(page),
				pageSize: 10,
				totalItems: totalTickets,
			},
			requestedTickets,
		),
	);
}

export async function createTicket(req: AuthRequest, res: Response) {
	const requestedTicketType = await db.query.ticketType.findFirst({
		where: {
			id: String(req.params.id),
		},
		with: {
			event: true,
		},
	});
	if (!requestedTicketType)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Ticket type not found."));
	const requestedEvent = requestedTicketType.event;
	if (
		requestedEvent &&
		requestedEvent.salesEndDay.valueOf() < Date.now().valueOf()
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
	await db
		.update(ticketType)
		.set({
			totalAvailable: requestedTicketType.totalAvailable - 1,
			totalSold: requestedTicketType.totalSold + 1,
		})
		.where(eq(ticketType.id, requestedTicketType.id));
	const [createdTicket] = await db
		.insert(ticket)
		.values({
			ticketTypeId: String(req.params.id),
			userId: req.user.id,
			code: nanoid(10),
		})
		.returning();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, createdTicket));
}

// ==================================================================
// doesn't check if ticket belongs to given eventId
// ==================================================================
export async function validateTicket(req: AuthRequest, res: Response) {
	const { eventId, ticketCode } = req.query;
	const [requestedEvent] = await db
		.select()
		.from(eventStaff)
		.where(
			and(
				eq(eventStaff.eventId, String(eventId)),
				eq(eventStaff.staffId, req.user.id),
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
		.where(eq(ticket.code, String(ticketCode)));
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
		.where(eq(ticket.id, String(requestedTicket.id)));
	return res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK));
}
