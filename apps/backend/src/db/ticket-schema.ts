import {
	boolean,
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

export const ticketType = pgTable("ticket_type", {
	id: uuid().primaryKey().defaultRandom(),
	name: text().notNull(),
	price: numeric().notNull(),
	totalAvailable: integer("total_available").notNull(),
	totalSold: integer("total_sold").notNull().default(0),
	eventId: uuid("event_id")
		.references(() => event.id)
		.notNull(),
});

export const ticket = pgTable("ticket", {
	id: uuid().primaryKey().defaultRandom(),
	isUsed: boolean("is_used").notNull().default(false),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	usedAt: timestamp("used_at"),
	ticketTypeId: uuid("ticket_type_id")
		.references(() => ticketType.id)
		.notNull(),
	userId: text("user_id")
		.references(() => user.id)
		.notNull(),
	code: varchar({ length: 10 }).notNull(),
});
