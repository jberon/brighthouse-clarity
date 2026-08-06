import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import personasRouter from "./personas";
import customersRouter from "./customers";
import scenariosRouter from "./scenarios";
import requestsRouter from "./requests";
import conversationsRouter from "./conversations";
import telemetryRouter from "./telemetry";
import advisorsRouter from "./advisors";
import insightsRouter from "./insights";
import adminRouter from "./admin";
import demoRouter from "./demo";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(personasRouter);
router.use(customersRouter);
router.use(scenariosRouter);
router.use(requestsRouter);
router.use(conversationsRouter);
router.use(telemetryRouter);
router.use(advisorsRouter);
router.use(insightsRouter);
router.use(adminRouter);
router.use(demoRouter);

export default router;
