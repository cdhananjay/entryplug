import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const event = pgTable("event", {
	id: uuid().primaryKey().defaultRandom(),
	adminId: text("admin_id")
		.references(() => user.id)
		.notNull(),
	name: text().notNull(),
	dateTime: timestamp("date_time").notNull(),
	venue: text().notNull(),
	salesEndDay: timestamp("sales_end_day").notNull(),
	slug: text().notNull().unique(),
});

export const eventStaff = pgTable("event_staff", {
	id: uuid().primaryKey().defaultRandom(),
	eventId: uuid()
		.references(() => event.id)
		.notNull(),
	staffId: text()
		.references(() => user.id)
		.notNull(),
});
