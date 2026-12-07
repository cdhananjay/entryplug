import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { db } from "../db/client";
import { user } from "../db/auth-schema";

export async function checkServer(_req: Request, res: Response) {
	return res.status(StatusCodes.OK).json({
		success: true,
		message: "Server running",
	});
}

export async function checkDb(_req: Request, res: Response) {
	try {
		await db.select().from(user).limit(1);
		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Db connected",
		});
	} catch (_err) {
		return res.status(StatusCodes.SERVICE_UNAVAILABLE).json({
			success: false,
			messsage: "Db unavailable",
		});
	}
}
