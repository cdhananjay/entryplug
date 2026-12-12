import { type RequestHandler, Router } from "express";
import {
	addStaffToEvent,
	createEvent,
	deleteEventById,
	getAllEvents,
	getEventById,
	getEventBySlug,
	getOwnedEvents,
	getStaffedEvents,
	updateEventById,
} from "../controllers/event.controllers";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
	addStaffToEventSchema,
	createEventSchema,
	deleteEventByIdSchema,
	getAllEventsSchema,
	getEventByIdSchema,
	getEventBySlugSchema,
	getOwnedEventsSchema,
	getStaffedEventsSchema,
	updateEventByIdSchema,
} from "../schemas/event.schemas";

const eventRouter = Router();

eventRouter.get("/", validate(getAllEventsSchema), getAllEvents);
eventRouter.get("/id/:id", validate(getEventByIdSchema), getEventById);
eventRouter.get("/slug/:slug", validate(getEventBySlugSchema), getEventBySlug);

eventRouter.use(isAuthenticated);

eventRouter.get(
	"/admin",
	validate(getOwnedEventsSchema),
	getOwnedEvents as RequestHandler,
);
eventRouter.get(
	"/staff",
	validate(getStaffedEventsSchema),
	getStaffedEvents as RequestHandler,
);
eventRouter.post(
	"/",
	validate(createEventSchema),
	createEvent as RequestHandler,
);
eventRouter.post(
	"/staff",
	validate(addStaffToEventSchema),
	addStaffToEvent as RequestHandler,
);
eventRouter.put(
	"/:id",
	validate(updateEventByIdSchema),
	updateEventById as RequestHandler,
);
eventRouter.delete(
	"/:id",
	validate(deleteEventByIdSchema),
	deleteEventById as RequestHandler,
);

export { eventRouter };
