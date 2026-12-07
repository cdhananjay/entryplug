import type { Request, Response } from "express";
import { db } from "../db/client";
import { ticket, ticketType } from "../db/ticket-schema";
import { StatusCodes } from "http-status-codes";
import { event } from "../db/event-schema";
import { eq } from "drizzle-orm";
import type { AuthRequest } from "../types/express";

export async function getTicketTypesByEventId(req: Request, res: Response) {
	const ticketTypes = await db
		.select()
		.from(ticketType)
		.where(eq(ticketType.eventId, Number(req.params.id)));
	return res.status(StatusCodes.OK).json(ticketTypes);
}

export async function createTicketType(req: AuthRequest, res: Response) {
	const reqEvent = await db
		.select()
		.from(event)
		.where(eq(event.id, req.body.eventId) && eq(event.adminId, req.user.id));
	if (!reqEvent) return res.status(StatusCodes.NOT_FOUND);
	const createdTicketType = await db.insert(ticketType).values({
		eventId: req.body.eventId,
		name: req.body.name,
		price: req.body.price,
		totalAvailable: req.body.totalAvailable,
		totalSold: req.body.totalSold,
	});
	return res.status(StatusCodes.CREATED).json(createdTicketType);
}

export async function createTicket(req: AuthRequest, res: Response) {
	const createdTicket = await db.insert(ticket).values({
		ticketTypeId: Number(req.params.id),
		userId: req.user.id,
	});
	return res.status(StatusCodes.CREATED).json(createdTicket);
}

export async function updateTicketTypeByEventIdNTicketId(
	req: AuthRequest,
	res: Response,
) {
	const { eventId, ticketId } = req.query;
	const reqEvent = await db
		.select()
		.from(event)
		.where(eq(event.id, Number(eventId)) && eq(event.adminId, req.user.id));
	if (!reqEvent) return res.status(StatusCodes.NOT_FOUND);
	const updatedTicket = await db
		.update(ticketType)
		.set({
			name: req.body.name,
			price: req.body.price,
		})
		.where(eq(ticketType.id, Number(ticketId)));
	return res.status(StatusCodes.OK).json(updatedTicket);
}
