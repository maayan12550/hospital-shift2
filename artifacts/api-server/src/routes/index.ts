import { Router, type IRouter } from "express";
import healthRouter from "./health";
import employeesRouter from "./employees";
import shiftsRouter from "./shifts";
import exceptionsRouter from "./exceptions";
import schedulesRouter from "./schedules";
import statsRouter from "./stats";
import attributeDefinitionsRouter from "./attribute-definitions";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/employees", employeesRouter);
router.use("/shifts", shiftsRouter);
router.use("/exceptions", exceptionsRouter);
router.use("/schedules", schedulesRouter);
router.use("/stats", statsRouter);
router.use("/attribute-definitions", attributeDefinitionsRouter);

export default router;
