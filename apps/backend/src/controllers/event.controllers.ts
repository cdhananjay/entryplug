import { and, eq, ilike } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import { nanoid } from "nanoid";
import slugify from "slugify";
import { user } from "../db/auth-schema";
import { db } from "../db/client";
import { event, eventStaff } from "../db/event-schema";
import { ticket, ticketType } from "../db/ticket-schema";
import type {
	ValidatedAuthRequestHandler,
	ValidatedRequestHandler,
} from "../middlewares/validate.middleware";
import type {
	addStaffToEventSchema,
	createEventSchema,
	deleteEventByIdSchema,
	getAllEventsSchema,
	getEventByIdSchema,
	getEventBySlugSchema,
	getOwnedEventsSchema,
	getStaffedEventsSchema,
	updateEventByIdSchema,
} from "../schemas/event.schemas";
import { ApiError } from "../util/api-error";
import { ApiResponse, PaginatedApiResponse } from "../util/api-response";

// Escape SQL LIKE wildcards (%, _, \) so user input is matched literally.
function escapeLike(term: string): string {
	let escaped = "";
	for (const char of term) {
		if (char === "\\" || char === "%" || char === "_") {
			escaped += "\\";
		}
		escaped += char;
	}
	return escaped;
}

export const getAllEvents: ValidatedRequestHandler<
	typeof getAllEventsSchema
> = async (_req, res) => {
	const { page, offset, name, venue, byDate } = res.locals.validated.query;

	const nameTerm = name?.trim();
	const venueTerm = venue?.trim();
	const namePattern = nameTerm ? `%${escapeLike(nameTerm)}%` : undefined;
	const venuePattern = venueTerm ? `%${escapeLike(venueTerm)}%` : undefined;

	const [totalEvents, requestedEvents] = await Promise.all([
		db.$count(
			event,
			and(
				namePattern ? ilike(event.name, namePattern) : undefined,
				venuePattern ? ilike(event.venue, venuePattern) : undefined,
			),
		),
		db.query.event.findMany({
			where: {
				...(namePattern ? { name: { ilike: namePattern } } : {}),
				...(venuePattern ? { venue: { ilike: venuePattern } } : {}),
			},
			with: { ticketTypes: true },
			offset: (page - 1) * 10 + offset,
			limit: 10,
			orderBy: { ...(byDate ? { dateTime: byDate } : {}), id: "asc" },
		}),
	]);

	const totalPages = Math.ceil(totalEvents / 10);
	return res.status(StatusCodes.OK).json(
		new PaginatedApiResponse(
			StatusCodes.OK,
			{
				totalPages: totalPages,
				offset: offset,
				page: page,
				pageSize: 10,
				totalItems: totalEvents,
			},
			requestedEvents,
		),
	);
};

export const getEventById: ValidatedRequestHandler<
	typeof getEventByIdSchema
> = async (_req, res) => {
	const { id } = res.locals.validated.params;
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
};

export const getEventBySlug: ValidatedRequestHandler<
	typeof getEventBySlugSchema
> = async (_req, res) => {
	const { slug } = res.locals.validated.params;
	const requestedEvent = await db.query.event.findFirst({
		where: {
			slug: slug,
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
};

export const getOwnedEvents: ValidatedAuthRequestHandler<
	typeof getOwnedEventsSchema
> = async (req, res) => {
	const { page, offset } = res.locals.validated.query;
	const [totalEvents, requestedEvents] = await Promise.all([
		db.$count(event, eq(event.adminId, req.user.id)),
		db.query.event.findMany({
			with: {
				admin: true,
				staff: true,
				ticketTypes: true,
			},
			where: {
				adminId: req.user.id,
			},
			offset: (page - 1) * 10 + offset,
			limit: 10,
		}),
	]);
	const totalPages = Math.ceil(totalEvents / 10);
	return res.status(StatusCodes.OK).json(
		new PaginatedApiResponse(
			StatusCodes.OK,
			{
				offset: offset,
				page: page,
				pageSize: 10,
				totalItems: totalEvents,
				totalPages: totalPages,
			},
			requestedEvents,
		),
	);
};

export const getStaffedEvents: ValidatedAuthRequestHandler<
	typeof getStaffedEventsSchema
> = async (req, res) => {
	const { page, offset } = res.locals.validated.query;
	const [totalEvents, data] = await Promise.all([
		db.$count(eventStaff, eq(eventStaff.staffId, req.user.id)),
		db.query.user.findFirst({
			with: {
				staffedEvents: {
					with: {
						admin: true,
						ticketTypes: true,
					},
					limit: 10,
					offset: (page - 1) * 10 + offset,
				},
			},
			where: {
				id: req.user.id,
			},
		}),
	]);
	const totalPages = Math.ceil(totalEvents / 10);
	const requestedEvents = data?.staffedEvents ?? [];
	return res.status(StatusCodes.OK).json(
		new PaginatedApiResponse(
			StatusCodes.OK,
			{
				offset: offset,
				page: page,
				pageSize: 10,
				totalItems: totalEvents,
				totalPages: totalPages,
			},
			requestedEvents,
		),
	);
};

export const createEvent: ValidatedAuthRequestHandler<
	typeof createEventSchema
> = async (req, res) => {
	const body = res.locals.validated.body;
	const dateTime = body.dateTime;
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
	const salesEndDay = body.salesEndDay;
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
			venue: body.venue,
			dateTime: body.dateTime,
			adminId: req.user.id,
			name: body.name,
			salesEndDay: body.salesEndDay,
			slug: slugify(`${body.name}-${nanoid(5)}`, {
				lower: true,
				strict: true,
			}),
		})
		.returning();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, createdEvent));
};

export const addStaffToEvent: ValidatedAuthRequestHandler<
	typeof addStaffToEventSchema
> = async (req, res) => {
	const { eventId, staffId } = res.locals.validated.query;
	const requestedEvent = await db.query.event.findFirst({
		where: {
			id: eventId,
		},
		with: {
			staff: true,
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
					"Only the event admin can add staff to this event.",
				),
			);
	const [preExisting] = requestedEvent.staff.filter(
		(user) => user.id === staffId,
	);
	if (preExisting)
		return res
			.status(StatusCodes.NO_CONTENT)
			.json(new ApiResponse(StatusCodes.NO_CONTENT));
	const [staffUser] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.id, staffId));
	if (!staffUser)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Staff user not found."));
	await db
		.insert(eventStaff)
		.values({
			eventId: eventId,
			staffId: staffId,
		})
		.onConflictDoNothing();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED));
};

export const updateEventById: ValidatedAuthRequestHandler<
	typeof updateEventByIdSchema
> = async (req, res) => {
	const { body, params } = res.locals.validated;
	const existingEvent = await db.query.event.findFirst({
		where: {
			id: params.id,
		},
	});
	if (!existingEvent)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Event not found."));
	if (existingEvent.adminId !== req.user.id)
		return res
			.status(StatusCodes.FORBIDDEN)
			.json(
				new ApiError(
					StatusCodes.FORBIDDEN,
					"Only the event admin can update this event.",
				),
			);
	const [updatedEvent] = await db
		.update(event)
		.set({
			name: body.name,
			venue: body.venue,
		})
		.where(and(eq(event.id, params.id), eq(event.adminId, req.user.id)))
		.returning();
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, updatedEvent));
};

export const deleteEventById: ValidatedAuthRequestHandler<
	typeof deleteEventByIdSchema
> = async (req, res) => {
	const { id } = res.locals.validated.params;
	const existingEvent = await db.query.event.findFirst({
		where: {
			id: id,
		},
	});
	if (!existingEvent)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Event not found."));
	if (existingEvent.adminId !== req.user.id)
		return res
			.status(StatusCodes.FORBIDDEN)
			.json(
				new ApiError(
					StatusCodes.FORBIDDEN,
					"Only the event admin can delete this event.",
				),
			);
	const [existingTicket] = await db
		.select({ id: ticket.id })
		.from(ticket)
		.innerJoin(ticketType, eq(ticket.ticketTypeId, ticketType.id))
		.where(eq(ticketType.eventId, id))
		.limit(1);
	if (existingTicket)
		return res
			.status(StatusCodes.CONFLICT)
			.json(
				new ApiError(
					StatusCodes.CONFLICT,
					"Cannot delete event with issued tickets.",
				),
			);
	await db
		.delete(event)
		.where(and(eq(event.id, id), eq(event.adminId, req.user.id)));
	return res
		.status(StatusCodes.NO_CONTENT)
		.json(new ApiResponse(StatusCodes.NO_CONTENT));
};
