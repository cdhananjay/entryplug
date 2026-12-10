import { Router, type RequestHandler } from "express";
import {
	createEvent,
	deleteEventById,
	getAllEvents,
	getEventById,
	getEventsByAdminId,
	updateEventById,
	getEventsByStaffId,
	addStaffToEvent,
	getEventBySlug,
} from "../controllers/event.controllers";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { cachedResponse } from "../middlewares/cached-response.middleware";

const eventRouter = Router();

eventRouter.get("/", cachedResponse("event"), getAllEvents);
eventRouter.get(
	"/admin",
	isAuthenticated,
	cachedResponse("event"),
	getEventsByAdminId as RequestHandler,
);
eventRouter.get(
	"/staff",
	isAuthenticated,
	cachedResponse("eventStaff"),
	getEventsByStaffId as RequestHandler,
);
eventRouter.get("/id/:id", cachedResponse("event"), getEventById);
eventRouter.get("/slug/:slug", cachedResponse("event"), getEventBySlug);
eventRouter.post("/", isAuthenticated, createEvent as RequestHandler);
eventRouter.put("/:id", isAuthenticated, updateEventById as RequestHandler);
eventRouter.post("/staff", isAuthenticated, addStaffToEvent as RequestHandler);
eventRouter.delete("/:id", isAuthenticated, deleteEventById as RequestHandler);

export { eventRouter };
