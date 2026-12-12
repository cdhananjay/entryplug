import { Router, type RequestHandler } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
	createTicket,
	getOwnedTickets,
	validateTicket,
} from "../controllers/ticket.controllers";

const ticketRouter = Router();

ticketRouter.use(isAuthenticated);

ticketRouter.get("/", getOwnedTickets as RequestHandler);
ticketRouter.post("/:id", createTicket as RequestHandler);
ticketRouter.patch("/", validateTicket as RequestHandler);

export { ticketRouter };
