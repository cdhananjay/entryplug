import { Router, type RequestHandler } from "express";
import {
	createEvent,
	deleteEventById,
	getAllEvents,
	getEventById,
	getEventByAdminId,
	updateEventById,
	getEventByStaffId,
} from "../controllers/event.controllers";
import { isAuthenticated } from "../auth";

const eventRouter = Router();

eventRouter.get("/", getAllEvents);
eventRouter.get("/admin", isAuthenticated, getEventByAdminId as RequestHandler);
eventRouter.get("/staff", isAuthenticated, getEventByStaffId as RequestHandler);
eventRouter.get("/:id", getEventById);
eventRouter.post("/", isAuthenticated, createEvent as RequestHandler);
eventRouter.put("/:id", isAuthenticated, updateEventById as RequestHandler);
eventRouter.delete("/:id", isAuthenticated, deleteEventById as RequestHandler);

export { eventRouter };
