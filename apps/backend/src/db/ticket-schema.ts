import {
	boolean,
	index,
	integer,
	numeric,
	pgTable,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { event } from "./event-schema";
import { user } from "./auth-schema";

export const ticketType = pgTable(
	"ticket_type",
	{
		id: uuid().primaryKey().defaultRandom(),
		name: text().notNull(),
		price: numeric().notNull(),
		totalAvailable: integer("total_available").notNull(),
		totalSold: integer("total_sold").notNull().default(0),
		eventId: uuid("event_id")
			.references(() => event.id, { onDelete: "cascade" })
			.notNull(),
	},
	(table) => [index("ticket_types_event_idx").on(table.eventId)],
);

export const ticket = pgTable(
	"ticket",
	{
		id: uuid().primaryKey().defaultRandom(),
		isUsed: boolean("is_used").notNull().default(false),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
		usedAt: timestamp("used_at", { withTimezone: true }),
		ticketTypeId: uuid("ticket_type_id")
			.references(() => ticketType.id, { onDelete: "restrict" })
			.notNull(),
		userId: text("user_id")
			.references(() => user.id, { onDelete: "cascade" })
			.notNull(),
		code: varchar({ length: 10 }).unique().notNull(),
	},
	(table) => [
		index("ticket_code_idx").on(table.code),
		index("ticket_user_idx").on(table.userId),
		index("ticket_ticket_type_idx").on(table.ticketTypeId),
	],
);
