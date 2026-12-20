import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "../util/api-error";

const REQUEST_TIMEOUT_MS = 30_000;

/** Neutralizes response write/header methods after a timeout response is sent. */
function silenceResponseWrites(res: Response) {
	const noopRes = () => res;
	res.status = noopRes;
	res.sendStatus = noopRes;
	res.json = noopRes;
	res.send = noopRes;
	res.set = noopRes;
	res.header = noopRes;
	res.setHeader = noopRes;
	res.removeHeader = () => {};
	res.writeHead = noopRes as unknown as Response["writeHead"];
	res.write = (() => true) as unknown as Response["write"];
	res.end = noopRes as unknown as Response["end"];
}

export async function requestTimeout(
	req: Request,
	res: Response,
	next: NextFunction,
) {
	const controller = new AbortController();
	req.abortSignal = controller.signal;

	const timer = setTimeout(() => {
		controller.abort(new Error("Request timeout"));
		if (!res.headersSent && !res.writableEnded) {
			res
				.status(StatusCodes.REQUEST_TIMEOUT)
				.json(new ApiError(StatusCodes.REQUEST_TIMEOUT, "Request timeout."));
			silenceResponseWrites(res);
		}
	}, REQUEST_TIMEOUT_MS);

	res.on("finish", () => clearTimeout(timer));
	res.on("close", () => {
		clearTimeout(timer);
		if (!res.writableEnded) {
			controller.abort(new Error("Client disconnected"));
		}
	});
	next();
}
