import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { event, eventStaff } from "../db/event-schema";
import type { AuthRequest } from "../types/express";
import { ApiResponse, PaginatedApiResponse } from "../util/api-response";
import { ApiError } from "../util/api-error";
import slugify from "slugify";
import { nanoid } from "nanoid";

export async function getAllEvents(req: Request, res: Response) {
	const { page, offset } = req.query;
	const totalEvents = await db.$count(event);
	const totalPages = Math.ceil(totalEvents / 10);
	const requestedEvents = await db.query.event.findMany({
		with: {
			ticketTypes: true,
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
				totalItems: totalEvents,
			},
			requestedEvents,
		),
	);
}

export async function getOwnedEvents(req: AuthRequest, res: Response) {
	const { page, offset } = req.query;
	const totalEvents = await db.$count(event, eq(event.adminId, req.user.id));
	const totalPages = Math.ceil(totalEvents / 10);
	const requestedEvents = await db.query.event.findMany({
		with: {
			admin: true,
			staff: true,
			ticketTypes: true,
		},
		where: {
			adminId: req.user.id,
		},
		offset: (Number(page) - 1) * 10 + Number(offset),
		limit: 10,
	});
	return res.status(StatusCodes.OK).json(
		new PaginatedApiResponse(
			StatusCodes.OK,
			{
				offset: Number(offset),
				page: Number(page),
				pageSize: 10,
				totalItems: totalEvents,
				totalPages: totalPages,
			},
			requestedEvents,
		),
	);
}

export async function getStaffedEvents(req: AuthRequest, res: Response) {
	const { page, offset } = req.query;
	const totalEvents = await db.$count(
		eventStaff,
		eq(eventStaff.staffId, req.user.id),
	);
	const totalPages = Math.ceil(totalEvents / 10);
	const data = await db.query.user.findFirst({
		with: {
			staffedEvents: {
				with: {
					admin: true,
					ticketTypes: true,
				},
				limit: 10,
				offset: (Number(page) - 1) * 10 + Number(offset),
			},
		},
		where: {
			id: req.user.id,
		},
	});
	const requestedEvents = data?.staffedEvents ?? [];
	return res.status(StatusCodes.OK).json(
		new PaginatedApiResponse(
			StatusCodes.OK,
			{
				offset: Number(offset),
				page: Number(page),
				pageSize: 10,
				totalItems: totalEvents,
				totalPages: totalPages,
			},
			requestedEvents,
		),
	);
}

export async function getEventById(req: Request, res: Response) {
	const id = String(req.params.id);
	const requestedEvent = await db.query.event.findFirst({
		where: {
			id: id,
		},
		with: {
			ticketTypes: true,
		},
	});
	if (!requestedEvent)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Event not found."));
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, requestedEvent));
}

export async function getEventBySlug(req: Request, res: Response) {
	const requestedEvent = await db.query.event.findFirst({
		where: {
			slug: String(req.params.slug),
		},
		with: {
			ticketTypes: true,
		},
	});
	if (!requestedEvent)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Event not found."));
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, requestedEvent));
}

export async function createEvent(req: AuthRequest, res: Response) {
	const dateTime = new Date(req.body.dateTime);
	if (dateTime.valueOf() < Date.now().valueOf()) {
		return res
			.status(StatusCodes.BAD_REQUEST)
			.json(
				new ApiError(
					StatusCodes.BAD_REQUEST,
					"Event date time must be in the future.",
				),
			);
	}
	const salesEndDay = new Date(req.body.salesEndDay);
	if (salesEndDay.valueOf() < Date.now().valueOf()) {
		return res
			.status(StatusCodes.BAD_REQUEST)
			.json(
				new ApiError(
					StatusCodes.BAD_REQUEST,
					"Sales end date time must be in the future.",
				),
			);
	}
	if (dateTime.valueOf() < salesEndDay.valueOf()) {
		return res
			.status(StatusCodes.BAD_REQUEST)
			.json(
				new ApiError(
					StatusCodes.BAD_REQUEST,
					"Sales end day must be before or on the date time of event.",
				),
			);
	}
	const [createdEvent] = await db
		.insert(event)
		.values({
			venue: req.body.venue,
			dateTime: req.body.dateTime,
			adminId: req.user.id,
			name: req.body.name,
			salesEndDay: req.body.salesEndDay,
			slug: slugify(`${req.body.name}-${nanoid(5)}`, {
				lower: true,
				strict: true,
			}),
		})
		.returning();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, createdEvent));
}

export async function updateEventById(req: AuthRequest, res: Response) {
	const [updatedEvent] = await db
		.update(event)
		.set({
			dateTime: req.body.dateTime,
			name: req.body.name,
			salesEndDay: req.body.salesEndDay,
			venue: req.body.venue,
		})
		.where(
			and(eq(event.id, String(req.params.id)), eq(event.adminId, req.user.id)),
		)
		.returning();
	if (!updatedEvent)
		return res
			.status(StatusCodes.UNAUTHORIZED)
			.json(
				new ApiError(
					StatusCodes.UNAUTHORIZED,
					"Unauthorized to update the given event. Or event not found.",
				),
			);
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, updatedEvent));
}

export async function addStaffToEvent(req: AuthRequest, res: Response) {
	const { eventId, staffId } = req.query;
	const requestedEvent = await db.query.event.findFirst({
		where: {
			id: String(eventId),
			adminId: req.user.id,
		},
		with: {
			staff: true,
		},
	});
	if (!requestedEvent)
		return res
			.status(StatusCodes.UNAUTHORIZED)
			.json(
				new ApiError(
					StatusCodes.UNAUTHORIZED,
					"Unauthorized to add staff to this event. Or event not found.",
				),
			);
	const [preExisting] = requestedEvent.staff.filter(
		(user) => user.id === staffId,
	);
	if (preExisting)
		return res
			.status(StatusCodes.NO_CONTENT)
			.json(new ApiResponse(StatusCodes.NO_CONTENT));
	await db.insert(eventStaff).values({
		eventId: String(eventId),
		staffId: String(staffId),
	});
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED));
}

export async function deleteEventById(req: AuthRequest, res: Response) {
	await db
		.delete(event)
		.where(and(eq(event.id, req.body.id), eq(event.adminId, req.user.id)));
	return res
		.status(StatusCodes.NO_CONTENT)
		.json(new ApiResponse(StatusCodes.NO_CONTENT));
}
