import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth";

import healthRoutes from "./routes/health.routes";

const app = express();

app.use(cors());
app.all("/api/auth/*", toNodeHandler(auth));
app.use(express.json());

app.use("/api/health", healthRoutes);

export default app;

