import { Router, type RequestHandler } from "express";
import { isAuthenticated } from "../auth";
import { createTicketType } from "../controllers/ticket.controllers";

const ticketRouter = Router();

ticketRouter.post("/", isAuthenticated, createTicketType as RequestHandler);

export { ticketRouter };
