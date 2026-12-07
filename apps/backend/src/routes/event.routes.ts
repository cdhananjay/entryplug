import { Router } from "express";
import {
	createEvent,
	deleteEventById,
	getEventById,
	updateEventById,
} from "../controllers/event.controllers";
import { isAuthenticated } from "../auth";

const eventRouter = Router();

eventRouter.get("/:id", getEventById);
eventRouter.post("/", isAuthenticated, createEvent);
eventRouter.put("/:id", isAuthenticated, updateEventById);
eventRouter.delete("/:id", isAuthenticated, deleteEventById);

export default eventRouter;
