import type { NextFunction, Request, Response } from "express";
import { redis } from "../app";
import { generateCacheKey } from "../util/generate-cache-key";

export type resourceType = "event" | "ticket" | "ticketType" | "eventStaff";

export function cachedResponse(resource: resourceType) {
	return async (req: Request, res: Response, next: NextFunction) => {
		if (req.method !== "GET") {
			return next();
		}

		const cacheKey = await generateCacheKey(req, resource);
		try {
			const cachedResponse = await redis.get(cacheKey);

			if (cachedResponse) {
				const cached = JSON.parse(cachedResponse);
				return res
					.status(cached.status)
					.set("Content-Type", cached.contentType)
					.send(cached.body);
			}
		} catch (error) {
			console.error("Cache read error:", error);
		}

		// Preserve original Express send method
		const originalSend = res.send.bind(res);

		// Intercept controller responses
		res.send = (body) => {
			const contentType = res.get("Content-Type") || "";

			// Cache successful JSON responses only
			if (
				res.statusCode >= 200 &&
				res.statusCode < 300 &&
				contentType.includes("application/json")
			) {
				const responseData = {
					status: res.statusCode,
					contentType,
					body: body?.toString(),
				};

				// Save asynchronously without delaying the response
				redis
					.set(cacheKey, JSON.stringify(responseData), { EX: 60 })
					.catch((error) => {
						console.error("Cache write error:", error);
					});
			}

			return originalSend(body);
		};

		next();
	};
}
