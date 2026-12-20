import type { NextFunction, Request, RequestHandler, Response } from "express";
import { StatusCodes } from "http-status-codes";
import type { z } from "zod";
import type { AuthRequest } from "../types/express";
import { ApiError } from "../util/api-error";

export type ValidatedLocals<T extends z.ZodType> = {
	validated: z.infer<T>;
};

export type ValidatedRequestHandler<T extends z.ZodType> = RequestHandler<
	Request["params"],
	unknown,
	unknown,
	Request["query"],
	ValidatedLocals<T>
>;

export type ValidatedAuthRequestHandler<T extends z.ZodType> = (
	req: AuthRequest,
	res: Response<unknown, ValidatedLocals<T>>,
	next: NextFunction,
) => unknown;

export const validate = <T extends z.ZodType>(
	schema: T,
): ValidatedRequestHandler<T> => {
	return (req, res, next) => {
		const result = schema.safeParse({
			params: req.params,
			query: req.query,
			body: req.body,
		});
		if (!result.success) {
			const errors = result.error.issues.map((issue) => ({
				field: issue.path.join("."),
				message: issue.message,
			}));
			console.error(errors);
			return res
				.status(StatusCodes.BAD_REQUEST)
				.json(
					new ApiError(StatusCodes.BAD_REQUEST, "Invalid request.", errors),
				);
		}
		res.locals.validated = result.data;
		next();
	};
};
