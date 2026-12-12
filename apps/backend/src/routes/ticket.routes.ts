import { Router, type RequestHandler } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
	createTicket,
	getOwnedTickets,
	validateTicket,
} from "../controllers/ticket.controllers";
import { validate } from "../middlewares/validate.middleware";
import {
	createTicketSchema,
	getOwnedTicketsSchema,
	validateTicketSchema,
} from "../schemas/ticket.schemas";

const ticketRouter = Router();

ticketRouter.use(isAuthenticated);

ticketRouter.get(
	"/",
	validate(getOwnedTicketsSchema),
	getOwnedTickets as RequestHandler,
);
ticketRouter.post(
	"/:id",
	validate(createTicketSchema),
	createTicket as RequestHandler,
);
ticketRouter.patch(
	"/",
	validate(validateTicketSchema),
	validateTicket as RequestHandler,
);

export { ticketRouter };
