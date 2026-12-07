import { Router } from "express";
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
eventRouter.get("/admin", isAuthenticated, getEventByAdminId);
eventRouter.get("/staff", isAuthenticated, getEventByStaffId);
eventRouter.get("/:id", getEventById);
eventRouter.post("/", isAuthenticated, createEvent);
eventRouter.put("/:id", isAuthenticated, updateEventById);
eventRouter.delete("/:id", isAuthenticated, deleteEventById);

export default eventRouter;
