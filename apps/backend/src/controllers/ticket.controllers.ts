import { and, eq, gt, sql } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import { nanoid } from "nanoid";
import { db } from "../db/client";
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
	if (req.abortSignal?.aborted) {
		return res
			.status(StatusCodes.REQUEST_TIMEOUT)
			.json(new ApiError(StatusCodes.REQUEST_TIMEOUT, "Request timeout."));
	}
	let result:
		| { ok: false; status: StatusCodes; message: string }
		| { ok: true; data: typeof ticket.$inferSelect | undefined };
	try {
		result = await db.transaction(async (tx) => {
			const requestedTicketType = await tx.query.ticketType.findFirst({
				where: {
					id: id,
				},
				with: {
					event: true,
				},
			});
			if (!requestedTicketType) {
				return {
					ok: false as const,
					status: StatusCodes.NOT_FOUND,
					message: "Ticket type not found.",
				};
			}
			const requestedEvent = requestedTicketType.event;
			if (
				requestedEvent &&
				requestedEvent.salesEndDay.valueOf() < Date.now().valueOf()
			) {
				return {
					ok: false as const,
					status: StatusCodes.BAD_REQUEST,
					message: "Sales end day has passed for the requested event.",
				};
			}
			const [updatedTicketType] = await tx
				.update(ticketType)
				.set({
					totalAvailable: sql`${ticketType.totalAvailable} - 1`,
					totalSold: sql`${ticketType.totalSold} + 1`,
				})
				.where(and(eq(ticketType.id, id), gt(ticketType.totalAvailable, 0)))
				.returning();
			if (!updatedTicketType) {
				return {
					ok: false as const,
					status: StatusCodes.CONFLICT,
					message: "All tickets of this type are sold.",
				};
			}
			const [createdTicket] = await tx
				.insert(ticket)
				.values({
					ticketTypeId: id,
					userId: req.user.id,
					code: nanoid(10),
				})
				.returning();
			if (req.abortSignal?.aborted) {
				tx.rollback();
			}
			return {
				ok: true as const,
				data: createdTicket,
			};
		});
	} catch (err) {
		if (req.abortSignal?.aborted) {
			return res
				.status(StatusCodes.REQUEST_TIMEOUT)
				.json(new ApiError(StatusCodes.REQUEST_TIMEOUT, "Request timeout."));
		}
		throw err;
	}
	if (!result.ok) {
		return res
			.status(result.status)
			.json(new ApiError(result.status, result.message));
	}
	return res
		.status(StatusCodes.CREATED)
		.json(new ApiResponse(StatusCodes.CREATED, result.data));
};

export const validateTicket: ValidatedAuthRequestHandler<
	typeof validateTicketSchema
> = async (req, res) => {
	const { eventId, ticketCode } = res.locals.validated.body;
	const requestedEvent = await db.query.event.findFirst({
		where: {
			id: eventId,
		},
		with: {
			staff: {
				where: {
					id: req.user.id,
				},
			},
		},
	});
	if (!requestedEvent)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json(new ApiError(StatusCodes.NOT_FOUND, "Event not found."));
	if (
		requestedEvent.adminId !== req.user.id &&
		requestedEvent.staff.length === 0
	)
		return res
			.status(StatusCodes.FORBIDDEN)
			.json(
				new ApiError(
					StatusCodes.FORBIDDEN,
					"Forbidden: you are not authorized to validate tickets for this event.",
				),
			);
	const data = await db.query.ticketType.findFirst({
		where: {
			eventId: eventId,
			tickets: {
				code: ticketCode,
			},
		},
		with: {
			tickets: {
				where: {
					code: ticketCode,
				},
			},
		},
	});
	const requestedTicket = data?.tickets[0];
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
	if (req.abortSignal?.aborted) {
		return res
			.status(StatusCodes.REQUEST_TIMEOUT)
			.json(new ApiError(StatusCodes.REQUEST_TIMEOUT, "Request timeout."));
	}
	let markedTicket: typeof ticket.$inferSelect | undefined;
	try {
		markedTicket = await db.transaction(async (tx) => {
			const [updated] = await tx
				.update(ticket)
				.set({
					isUsed: true,
					usedAt: new Date(),
				})
				.where(and(eq(ticket.id, requestedTicket.id), eq(ticket.isUsed, false)))
				.returning();
			if (req.abortSignal?.aborted) {
				tx.rollback();
			}
			return updated;
		});
	} catch (err) {
		if (req.abortSignal?.aborted) {
			return res
				.status(StatusCodes.REQUEST_TIMEOUT)
				.json(new ApiError(StatusCodes.REQUEST_TIMEOUT, "Request timeout."));
		}
		throw err;
	}
	if (!markedTicket) {
		const latestTicket = await db.query.ticket.findFirst({
			where: {
				id: requestedTicket.id,
			},
		});
		return res
			.status(StatusCodes.BAD_REQUEST)
			.json(
				new ApiError(
					StatusCodes.BAD_REQUEST,
					`Ticket already used on ${latestTicket?.usedAt?.toString() ?? "a previous scan"}`,
				),
			);
	}
	return res.status(StatusCodes.OK).json(new ApiResponse(StatusCodes.OK));
};
