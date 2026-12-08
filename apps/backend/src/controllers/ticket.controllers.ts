import type { Request, Response } from "express";
import { db } from "../db/client";
import { ticket, ticketType } from "../db/ticket-schema";
import { StatusCodes } from "http-status-codes";
import { event, eventStaff } from "../db/event-schema";
import { and, eq } from "drizzle-orm";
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
		.where(and(eq(event.id, req.body.eventId), eq(event.adminId, req.user.id)));
	if (reqEvent.length === 0) return res.status(StatusCodes.NOT_FOUND);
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
	const reqTicketType = await db
		.select()
		.from(ticketType)
		.where(eq(ticketType.id, Number(req.params.id)));
	if (reqTicketType.length === 0 || !reqTicketType[0])
		return res.status(StatusCodes.NOT_FOUND);
	if (reqTicketType[0].totalAvailable === 0)
		return res.status(StatusCodes.NOT_FOUND).json({
			message: "All tickets of this type are sold.",
		});
	await db.update(ticketType).set({
		totalAvailable: reqTicketType[0].totalAvailable - 1,
		totalSold: reqTicketType[0].totalSold + 1,
	});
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
		.where(and(eq(event.id, Number(eventId)), eq(event.adminId, req.user.id)));
	if (reqEvent.length === 0) return res.status(StatusCodes.NOT_FOUND);
	const updatedTicket = await db
		.update(ticketType)
		.set({
			name: req.body.name,
			price: req.body.price,
		})
		.where(eq(ticketType.id, Number(ticketId)));
	return res.status(StatusCodes.OK).json(updatedTicket);
}

export async function validateTicket(req: AuthRequest, res: Response) {
	const { eventId, ticketId } = req.query;
	const reqEvent = await db
		.select()
		.from(eventStaff)
		.where(
			and(
				eq(eventStaff.eventId, Number(eventId)),
				eq(eventStaff.userId, req.user.id),
			),
		);
	if (reqEvent.length === 0) return res.status(StatusCodes.UNAUTHORIZED);
	const reqTicket = await db
		.select()
		.from(ticket)
		.where(eq(ticket.id, Number(ticketId)));
	if (reqTicket.length === 0 || !reqTicket[0])
		return res.status(StatusCodes.NOT_FOUND);
	if (reqTicket[0].isUsed)
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: `Ticket already used on ${reqTicket[0].usedAt?.toString()}`,
		});
	await db
		.update(ticket)
		.set({
			isUsed: true,
			usedAt: new Date(),
		})
		.where(eq(ticket.id, Number(ticketId)));
	return res.status(StatusCodes.OK);
}
