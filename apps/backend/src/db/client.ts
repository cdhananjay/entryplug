import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { authRelations } from "./auth-schema";
import { relations } from "./schema";

export const pool = new Pool({
	connectionString: process.env.DATABASE_URL as string,
	max: 10,
	idleTimeoutMillis: 30_000,
	connectionTimeoutMillis: 15_000,
});

// Prevent idle Neon WebSocket disconnects from causing unhandled error crashes.
pool.on("error", (err: Error) => {
	console.error("Database pool error:", err);
});

const db = drizzle({
	client: pool,
	relations: { ...authRelations, ...relations },
});

export { db };
