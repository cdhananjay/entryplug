import express from "express";
import cors from "cors";

import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth";

import healthRouter from "./routes/health.routes";
import eventRouter from "./routes/event.routes";

const app = express();

app.use(cors());

app.all("/api/auth/*", toNodeHandler(auth));

app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/event", eventRouter);

export default app;
