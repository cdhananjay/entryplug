import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { redisStorage } from "@better-auth/redis-storage";
import { betterAuth } from "better-auth";
import Redis from "ioredis";
import { db } from "./db/client";
import * as schema from "./db/schema";

export const redis = new Redis(process.env.REDIS_URL as string);

redis.on("error", (err) => {
	console.error("Redis error:", err);
});

export const auth = betterAuth({
	baseURL: process.env.BETTER_AUTH_URL as string,
	secondaryStorage: redisStorage({
		client: redis,
	}),
	advanced: {
		trustedProxyHeaders: true,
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
