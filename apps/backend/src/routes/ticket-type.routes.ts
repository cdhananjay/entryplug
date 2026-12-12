import { Router, type RequestHandler } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
	createTicketType,
	updateTicketTypeById,
} from "../controllers/ticket-type.controllers";

const ticketTypeRouter = Router();

ticketTypeRouter.use(isAuthenticated);

ticketTypeRouter.post("/", createTicketType as RequestHandler);
ticketTypeRouter.put("/", updateTicketTypeById as RequestHandler);

export { ticketTypeRouter };
