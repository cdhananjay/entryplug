import express from "express";
import cors from "cors";
import morgan from "morgan";

import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth";

import { healthRouter } from "./routes/health.routes";
import { eventRouter } from "./routes/event.routes";
import { ticketRouter } from "./routes/ticket.routes";
import { noCache } from "./middlewares/no-cache.middleware";
import { requestTimeout } from "./middlewares/timeout.middleware";
import { shutdownCheck } from "./middlewares/shutdown.middleware";
// import { createClient } from "redis";
import { ticketTypeRouter } from "./routes/ticket-type.routes";

const app = express();

// export const redis = await createClient({ url: process.env.REDIS_URL })
// 	.on("error", (err) => {
// 		console.error("Redis Client Error: ", err);
// 		process.exit(1);
// 	})
// 	.connect();

app.use(morgan("dev"));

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

app.use(express.json());

app.use("/api/health", noCache, healthRouter);

app.use("/api/event", eventRouter);
app.use("/api/ticket", ticketRouter);
app.use("/api/ticket-type", ticketTypeRouter);

export default app;
