import { Router, type IRouter } from "express";
import healthRouter from "./health";
import employeesRouter from "./employees";
import shiftsRouter from "./shifts";
import exceptionsRouter from "./exceptions";
import schedulesRouter from "./schedules";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/employees", employeesRouter);
router.use("/shifts", shiftsRouter);
router.use("/exceptions", exceptionsRouter);
router.use("/schedules", schedulesRouter);
router.use("/stats", statsRouter);

export default router;
