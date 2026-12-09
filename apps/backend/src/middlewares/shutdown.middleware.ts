import type { NextFunction, Request, Response } from "express";
import { isShuttingDown } from "../util/graceful-shutdown";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "../util/api-error";

export async function shutdownCheck(
	_req: Request,
	res: Response,
	next: NextFunction,
) {
	if (isShuttingDown)
		return res
			.status(StatusCodes.SERVICE_UNAVAILABLE)
			.json(
				new ApiError(StatusCodes.SERVICE_UNAVAILABLE, "Server shutting down."),
			);
	next();
}
