import { Router, type RequestHandler } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
	createTicket,
	createTicketType,
	getTickets,
	getTicketTypesByEventId,
	updateTicketTypeByEventIdNTicketId,
	validateTicket,
} from "../controllers/ticket.controllers";
import { cachedResponse } from "../middlewares/cached-response.middleware";

const ticketRouter = Router();

ticketRouter.get(
	"/",
	isAuthenticated,
	cachedResponse("ticket"),
	getTickets as RequestHandler,
);
ticketRouter.get("/:id", cachedResponse("ticketType"), getTicketTypesByEventId);
ticketRouter.post("/", isAuthenticated, createTicketType as RequestHandler);
ticketRouter.post("/:id", isAuthenticated, createTicket as RequestHandler);
ticketRouter.put(
	"/",
	isAuthenticated,
	updateTicketTypeByEventIdNTicketId as RequestHandler,
);
ticketRouter.patch("/", isAuthenticated, validateTicket as RequestHandler);

export { ticketRouter };
