import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { db } from "./db/client";
import * as schema from "./db/schema";
import { redisStorage } from "@better-auth/redis-storage";
import Redis from "ioredis";

export const redis = new Redis(process.env.REDIS_URL as string);

export const auth = betterAuth({
	secondaryStorage: redisStorage({
		client: redis,
	}),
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
