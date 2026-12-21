import { sql } from "drizzle-orm";
import {
	check,
	index,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const event = pgTable(
	"event",
	{
		id: uuid().primaryKey().defaultRandom(),
		adminId: text("admin_id")
			.references(() => user.id, { onDelete: "cascade" })
			.notNull(),
		name: text().notNull(),
		dateTime: timestamp("date_time", { withTimezone: true }).notNull(),
		venue: text().notNull(),
		salesEndDay: timestamp("sales_end_day", { withTimezone: true }).notNull(),
		slug: text().notNull().unique(),
	},
	(table) => [
		index("admin_id_idx").on(table.adminId),
		index("slug_idx").on(table.slug),
		index("name_search_index").using("gin", table.name.op("gin_trgm_ops")),
		index("venue_search_index").using("gin", table.venue.op("gin_trgm_ops")),
		check(
			"sales_end_before_or_on_event_date_time_check",
			sql`${table.salesEndDay} <= ${table.dateTime}`,
		),
	],
);

export const eventStaff = pgTable(
	"event_staff",
	{
		eventId: uuid("event_id")
			.references(() => event.id, { onDelete: "cascade" })
			.notNull(),
		staffId: text("staff_id")
			.references(() => user.id, { onDelete: "cascade" })
			.notNull(),
	},
	(table) => [primaryKey({ columns: [table.eventId, table.staffId] })],
);
