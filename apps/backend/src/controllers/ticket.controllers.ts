import { and, eq } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import { nanoid } from "nanoid";
import { db } from "../db/client";
import { eventStaff } from "../db/event-schema";
import { ticket, ticketType } from "../db/ticket-schema";
import type { ValidatedAuthRequestHandler } from "../middlewares/validate.middleware";
import type {
	createTicketSchema,
	getOwnedTicketsSchema,
	validateTicketSchema,
} from "../schemas/ticket.schemas";
import { ApiError } from "../util/api-error";
import { ApiResponse, PaginatedApiResponse } from "../util/api-response";

export const getOwnedTickets: ValidatedAuthRequestHandler<
	typeof getOwnedTicketsSchema
> = async (req, res) => {
	const { page, offset } = res.locals.validated.query;
	const [totalTickets, requestedTickets] = await Promise.all([
		db.$count(ticket, eq(ticket.userId, req.user.id)),
		db.query.ticket.findMany({
			where: {
				owner: {
					id: req.user.id,
				},
			},
			with: {
				type: true,
			},
			offset: (page - 1) * 10 + offset,
			limit: 10,
		}),
	]);
	const totalPages = Math.ceil(totalTickets / 10);
	return res.status(StatusCodes.OK).json(
		new PaginatedApiResponse(
			StatusCodes.OK,
			{
				totalPages: totalPages,
				offset: offset,
				page: page,
				pageSize: 10,
				totalItems: totalTickets,
			},
			requestedTickets,
		),
	);
};

export const createTicket: ValidatedAuthRequestHandler<
	typeof createTicketSchema
> = async (req, res) => {
	const id = res.locals.validated.params.id;
	const requestedTicketType = await db.query.ticketType.findFirst({
		where: {
			id: id,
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
			ticketTypeId: id,
			userId: req.user.id,
			code: nanoid(10),
		})
		.returning();
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, createdTicket));
};

// ==================================================================
// doesn't check if ticket belongs to given eventId
// ==================================================================
export const validateTicket: ValidatedAuthRequestHandler<
	typeof validateTicketSchema
> = async (req, res) => {
	const { eventId, ticketCode } = res.locals.validated.body;
	const [requestedEvent] = await db
		.select()
		.from(eventStaff)
		.where(
			and(eq(eventStaff.eventId, eventId), eq(eventStaff.staffId, req.user.id)),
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
		.where(eq(ticket.code, ticketCode));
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
		.where(eq(ticket.id, requestedTicket.id));
	return res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK));
};
