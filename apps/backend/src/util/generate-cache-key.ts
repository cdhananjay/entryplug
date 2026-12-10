import type { Request } from "express";
import type { AuthRequest } from "../types/express";
import { redis } from "../app";
import type { resourceType } from "../middlewares/cached-response.middleware";

export async function generateCacheKey(
	req: Request | AuthRequest,
	resource: resourceType,
) {
	let baseUrl = req.path;

	// Remove trailing slashes
	while (baseUrl.endsWith("/")) {
		baseUrl = baseUrl.slice(0, -1);
	}

	baseUrl = baseUrl.replaceAll("/", ":");

	const userId = req.user?.id || "public";

	const versionKey = `${resource}:version:${userId}`;

	const version = (await redis.get(versionKey)) || "1";

	const sortedParams = Object.keys(req.query)
		.sort()
		.map((key) => {
			const value = req.query[key];
			return `${key}=${Array.isArray(value) ? value.join(",") : value}`;
		})
		.join("&");

	return sortedParams
		? `${baseUrl}:${userId}:v${version}:${sortedParams}`
		: `${baseUrl}:${userId}:v${version}`;
}
