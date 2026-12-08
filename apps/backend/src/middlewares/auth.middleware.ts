import { fromNodeHeaders } from "better-auth/node";
import type { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { auth } from "../auth";

export const isAuthenticated = async (
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	try {
		const session = await auth.api.getSession({
			headers: fromNodeHeaders(req.headers),
		});

		if (!session) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: "Please login first",
			});
		}

		req.user = session.user;
		req.session = session.session;

		next();
	} catch (_error) {
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Authentication failed",
		});
	}
};
