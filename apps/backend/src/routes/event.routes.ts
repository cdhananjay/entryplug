import { Router, type RequestHandler } from "express";
import {
	createEvent,
	deleteEventById,
	getAllEvents,
	getEventById,
	getOwnedEvents,
	updateEventById,
	getStaffedEvents,
	addStaffToEvent,
	getEventBySlug,
} from "../controllers/event.controllers";
import { isAuthenticated } from "../middlewares/auth.middleware";

const eventRouter = Router();

eventRouter.get("/", getAllEvents);
eventRouter.get("/id/:id", getEventById);
eventRouter.get("/slug/:slug", getEventBySlug);

eventRouter.use(isAuthenticated);

eventRouter.get("/admin", getOwnedEvents as RequestHandler);
eventRouter.get("/staff", getStaffedEvents as RequestHandler);
eventRouter.post("/", createEvent as RequestHandler);
eventRouter.post("/staff", addStaffToEvent as RequestHandler);
eventRouter.put("/:id", updateEventById as RequestHandler);
eventRouter.delete("/:id", deleteEventById as RequestHandler);

export { eventRouter };
