import { Router, type RequestHandler } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
	createTicketType,
	updateTicketTypeById,
} from "../controllers/ticket-type.controllers";
import { validate } from "../middlewares/validate.middleware";
import {
	createTicketTypeSchema,
	updateTicketTypeByIdSchema,
} from "../schemas/ticket-type.schemas";

const ticketTypeRouter = Router();

ticketTypeRouter.use(isAuthenticated);

ticketTypeRouter.post(
	"/",
	validate(createTicketTypeSchema),
	createTicketType as RequestHandler,
);
ticketTypeRouter.put(
	"/:id",
	validate(updateTicketTypeByIdSchema),
	updateTicketTypeById as RequestHandler,
);

export { ticketTypeRouter };
