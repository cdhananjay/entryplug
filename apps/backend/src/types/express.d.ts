import type { User, Session } from "better-auth";
import type { Request } from "express";

declare global {
	namespace Express {
		interface Request {
			user?: User;
			session?: Session;
		}
	}
}

interface AuthRequest extends Request {
	user: User;
	session: Session;
}

export { AuthRequest };
