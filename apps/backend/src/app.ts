import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, {
	type NextFunction,
	type Request,
	type Response,
} from "express";
import { rateLimit } from "express-rate-limit";
import { StatusCodes } from "http-status-codes";
import morgan from "morgan";
import { auth } from "./auth";
import { noCache } from "./middlewares/no-cache.middleware";
import { shutdownCheck } from "./middlewares/shutdown.middleware";
import { requestTimeout } from "./middlewares/timeout.middleware";
import { eventRouter } from "./routes/event.routes";
import { healthRouter } from "./routes/health.routes";
import { ticketRouter } from "./routes/ticket.routes";
import { ticketTypeRouter } from "./routes/ticket-type.routes";
import { ApiError } from "./util/api-error";

const app = express();

app.set("trust proxy", 1);
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.use(
	cors({
		methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
		origin: [process.env.FRONTEND_URL as string],
		allowedHeaders: ["Content-Type", "Authorization"],
		credentials: true,
	}),
);

app.use(shutdownCheck);
app.use(requestTimeout);

app.all("/api/auth/{*splat}", toNodeHandler(auth));

app.use("/api/health", noCache, healthRouter);

app.use(
	rateLimit({
		windowMs: 60_000,
		limit: 100,
		standardHeaders: "draft-8",
		legacyHeaders: false,
		message: new ApiError(
			StatusCodes.TOO_MANY_REQUESTS,
			"Too many requests. Please try again later.",
		),
	}),
);

app.use(express.json());

app.use("/api/events", eventRouter);
app.use("/api/tickets", ticketRouter);
app.use("/api/ticket-types", ticketTypeRouter);

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
	if (res.headersSent) {
		return next(err);
	}
	console.error("Unhandled route error:", err);
	return res
		.status(StatusCodes.INTERNAL_SERVER_ERROR)
		.json(
			new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Internal server error."),
		);
});

export default app;
