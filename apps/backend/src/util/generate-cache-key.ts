import type { Request } from "express";
import type { AuthRequest } from "../types/express";

export function generateCacheKey(req: Request | AuthRequest) {
	const baseUrl = req.path.replace(/\/+|\?\/+$ /g, "").replace(/\//g, ":");
	const params = req.query;

	const sortedParams = Object.keys(params)
		.sort()
		.map((key) => `${key}=${params[key]}`)
		.join("&");
	return sortedParams ? `${baseUrl}:${sortedParams}` : baseUrl;
}
