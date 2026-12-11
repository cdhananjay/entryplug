import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { db } from "./db/client";
import * as schema from "./db/schema";

export const auth = betterAuth({
	advanced: {
		database: {
			joins: true,
		},
	},
	trustedOrigins: [process.env.FRONTEND_URL as string],
	emailAndPassword: {
		enabled: true,
	},
	database: drizzleAdapter(db, {
		provider: "pg",
		schema,
	}),
});
