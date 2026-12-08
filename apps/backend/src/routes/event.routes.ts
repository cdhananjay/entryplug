import { Router, type RequestHandler } from "express";
import {
	createEvent,
	deleteEventById,
	getAllEvents,
	getEventById,
	getEventByAdminId,
	updateEventById,
	getEventByStaffId,
	addStaffToEvent,
} from "../controllers/event.controllers";
import { isAuthenticated } from "../middlewares/auth.middleware";

const eventRouter = Router();

eventRouter.get("/", getAllEvents);
eventRouter.get("/admin", isAuthenticated, getEventByAdminId as RequestHandler);
eventRouter.get("/staff", isAuthenticated, getEventByStaffId as RequestHandler);
eventRouter.get("/:id", getEventById);
eventRouter.post("/", isAuthenticated, createEvent as RequestHandler);
eventRouter.put("/:id", isAuthenticated, updateEventById as RequestHandler);
eventRouter.post("/staff", isAuthenticated, addStaffToEvent as RequestHandler);
eventRouter.delete("/:id", isAuthenticated, deleteEventById as RequestHandler);

export { eventRouter };
