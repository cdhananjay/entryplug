import { eq } from "drizzle-orm";
import { db } from "../db/client";
import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { event, eventStaff } from "../db/event-schema";

export async function getAllEvents(_req: Request, res: Response) {
	const reqEvent = await db.select().from(event);
	if (reqEvent == null) return res.status(StatusCodes.NOT_FOUND);
	return res.status(StatusCodes.OK).json(reqEvent);
}

export async function getEventByAdminId(req: Request, res: Response) {
	if (!req.user?.id) return res.status(StatusCodes.UNAUTHORIZED);
	const reqEvent = await db
		.select()
		.from(event)
		.where(eq(event.adminId, req.user?.id));
	if (reqEvent == null) return res.status(StatusCodes.NOT_FOUND);
	return res.status(StatusCodes.OK).json(reqEvent);
}

export async function getEventByStaffId(req: Request, res: Response) {
	if (!req.user?.id) return res.status(StatusCodes.UNAUTHORIZED);
	const eventIds = await db
		.select()
		.from(eventStaff)
		.where(eq(eventStaff.userId, req.user?.id));
	const events = [];
	for (const id of eventIds) {
		events.push(await db.select().from(event).where(eq(event.id, id.eventId)));
	}
	return res.status(StatusCodes.OK).json(events);
}

export async function getEventById(req: Request, res: Response) {
	const id = Number(req.params.id);
	const reqEvent = await db.select().from(event).where(eq(event.id, id));
	if (reqEvent == null) return res.status(StatusCodes.NOT_FOUND);
	return res.status(StatusCodes.OK).json(reqEvent);
}

export async function createEvent(req: Request, res: Response) {
	if (!req.user?.id) return res.status(StatusCodes.UNAUTHORIZED);
	const createdEvent = await db.insert(event).values({
		venue: req.body.venue,
		dateTime: req.body.dateTime,
		adminId: req.user?.id,
		name: req.body.name,
		salesEndDay: req.body.sales_end_day,
	});
	return res.status(StatusCodes.CREATED).json(createdEvent);
}

export async function updateEventById(req: Request, res: Response) {
	if (!req.user?.id) return res.status(StatusCodes.UNAUTHORIZED);
	const updatedEvent = await db
		.update(event)
		.set({
			dateTime: req.body.dateTime,
			name: req.body.name,
			salesEndDay: req.body.salesEndDay,
			venue: req.body.venue,
		})
		.where(
			eq(event.id, Number(req.params.id)) && eq(event.adminId, req.user?.id),
		);
	return res.status(StatusCodes.OK).json(updatedEvent);
}

export async function deleteEventById(req: Request, res: Response) {
	if (!req.user?.id) return res.status(StatusCodes.UNAUTHORIZED);
	await db
		.delete(event)
		.where(eq(event.id, req.body.id) && eq(event.adminId, req.user?.id));
	return res.status(StatusCodes.NO_CONTENT);
}
