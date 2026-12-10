import { redis } from "../app";
import type { resourceType } from "../middlewares/cached-response.middleware";

export async function invalidateCache(resource: resourceType, userId: string) {
	await redis.incr(`${resource}:version:${userId}`);
}
