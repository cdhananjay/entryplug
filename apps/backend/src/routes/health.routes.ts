import { Router } from "express";
import { checkDb, checkServer } from "../controllers/health.controllers";

const healthRouter = Router();

healthRouter.get("/", checkServer);
healthRouter.get("/db", checkDb);

export default healthRouter;
