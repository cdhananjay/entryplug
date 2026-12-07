import type { Response } from "express";
import { db } from "../db/client";
import { ticket, ticketType } from "../db/ticket-schema";
import { StatusCodes } from "http-status-codes";
import { event } from "../db/event-schema";
import { eq } from "drizzle-orm";
import type { AuthRequest } from "../types/express";

export async function createTicketType(req: AuthRequest, res: Response) {
	const reqEvent = await db
		.select()
		.from(event)
		.where(eq(event.id, req.body.eventId) && eq(event.adminId, req.user?.id));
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
		ticketTypeId: req.body.ticketTypeId,
		userId: req.user.id,
	});
	return res.status(StatusCodes.CREATED).json(createdTicket);
}
