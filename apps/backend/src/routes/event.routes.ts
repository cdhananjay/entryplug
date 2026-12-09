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

const eventRouter = Router();

eventRouter.get("/", getAllEvents);
eventRouter.get(
	"/admin",
	isAuthenticated,
	getEventsByAdminId as RequestHandler,
);
eventRouter.get(
	"/staff",
	isAuthenticated,
	getEventsByStaffId as RequestHandler,
);
eventRouter.get("/id/:id", getEventById);
eventRouter.get("/slug/:slug", getEventBySlug);
eventRouter.post("/", isAuthenticated, createEvent as RequestHandler);
eventRouter.put("/:id", isAuthenticated, updateEventById as RequestHandler);
eventRouter.post("/staff", isAuthenticated, addStaffToEvent as RequestHandler);
eventRouter.delete("/:id", isAuthenticated, deleteEventById as RequestHandler);

export { eventRouter };
