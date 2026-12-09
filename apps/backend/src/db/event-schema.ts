import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const event = pgTable("event", {
	id: integer().primaryKey().generatedAlwaysAsIdentity(),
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
	id: integer().primaryKey().generatedAlwaysAsIdentity(),
	eventId: integer()
		.references(() => event.id)
		.notNull(),
	userId: text()
		.references(() => user.id)
		.notNull(),
});
