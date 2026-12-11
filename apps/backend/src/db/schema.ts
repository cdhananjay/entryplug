import { user, account, session, verification } from "./auth-schema";
import { event, eventStaff } from "./event-schema";
import { ticket, ticketType } from "./ticket-schema";
import { defineRelations } from "drizzle-orm";

export const relations = defineRelations(
	{ user, event, ticketType, ticket, eventStaff },
	(r) => ({
		user: {
			ownedEvents: r.many.event({
				from: r.user.id,
				to: r.event.adminId,
			}),
			tickets: r.many.ticket({
				from: r.user.id,
				to: r.ticket.userId,
			}),
			staffedEvents: r.many.event({
				from: r.user.id.through(r.eventStaff.staffId),
				to: r.event.id.through(r.eventStaff.eventId),
			}),
		},
		event: {
			admin: r.one.user({
				from: r.event.adminId,
				to: r.user.id,
			}),
			ticketTypes: r.many.ticketType({
				from: r.event.id,
				to: r.ticketType.eventId,
			}),
			staff: r.many.user({
				from: r.event.id.through(r.eventStaff.eventId),
				to: r.user.id.through(r.eventStaff.staffId),
			}),
		},
		ticketType: {
			event: r.one.event({
				from: r.ticketType.eventId,
				to: r.event.id,
			}),
			tickets: r.many.ticket({
				from: r.ticketType.id,
				to: r.ticket.ticketTypeId,
			}),
		},
		ticket: {
			type: r.one.ticketType({
				from: r.ticket.ticketTypeId,
				to: r.ticketType.id,
			}),
			owner: r.one.user({
				from: r.ticket.userId,
				to: r.user.id,
			}),
		},
		eventStaff: {
			event: r.one.event({
				from: r.eventStaff.eventId,
				to: r.event.id,
			}),
			staff: r.one.user({
				from: r.eventStaff.staffId,
				to: r.user.id,
			}),
		},
	}),
);

export { user, account, session, verification };
export { event, eventStaff };
export { ticket, ticketType };
