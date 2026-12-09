import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "../util/api-error";

export async function requestTimeout(
	_req: Request,
	res: Response,
	next: NextFunction,
) {
	const timer = setTimeout(() => {
		if (!res.headersSent) {
			res
				.status(StatusCodes.REQUEST_TIMEOUT)
				.json(new ApiError(StatusCodes.REQUEST_TIMEOUT, "Request timeout."));
		}
	}, 10000);

	res.on("finish", () => clearTimeout(timer));
	res.on("close", () => clearTimeout(timer));
	next();
}
