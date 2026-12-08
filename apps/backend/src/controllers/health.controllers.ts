import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { db } from "../db/client";
import { user } from "../db/auth-schema";
import { ApiResponse } from "../util/api-response";
import { ApiError } from "../util/api-error";

export async function checkServer(_req: Request, res: Response) {
	return res
		.status(StatusCodes.OK)
		.json(new ApiResponse(StatusCodes.OK, { message: "server running" }));
}

export async function checkDb(_req: Request, res: Response) {
	try {
		await db.select().from(user).limit(1);
		return res
			.status(StatusCodes.OK)
			.json(new ApiResponse(StatusCodes.OK, { message: "Db running" }));
	} catch (_err) {
		return res
			.status(StatusCodes.SERVICE_UNAVAILABLE)
			.json(new ApiError(StatusCodes.SERVICE_UNAVAILABLE, "Db unavailable"));
	}
}
