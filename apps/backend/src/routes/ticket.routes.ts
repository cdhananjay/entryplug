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

const ticketRouter = Router();

ticketRouter.get("/", isAuthenticated, getTickets as RequestHandler);
ticketRouter.get("/:id", getTicketTypesByEventId);
ticketRouter.post("/", isAuthenticated, createTicketType as RequestHandler);
ticketRouter.post("/:id", isAuthenticated, createTicket as RequestHandler);
ticketRouter.put(
	"/",
	isAuthenticated,
	updateTicketTypeByEventIdNTicketId as RequestHandler,
);
ticketRouter.patch("/", isAuthenticated, validateTicket as RequestHandler);

export { ticketRouter };
