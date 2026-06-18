import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import * as controller from "./safety-timer.controller";
import {
  startSafetyTimerSchema,
  stopSafetyTimerSchema,
  extendSafetyTimerSchema
} from "./alert-extra.schemas";

export const safetyTimerRouter = Router();

safetyTimerRouter.use(requireAuth);
safetyTimerRouter.post("/", validate(startSafetyTimerSchema), asyncHandler(controller.start));
safetyTimerRouter.get("/active", asyncHandler(controller.active));
safetyTimerRouter.post("/active/stop", validate(stopSafetyTimerSchema), asyncHandler(controller.stop));
safetyTimerRouter.post("/active/extend", validate(extendSafetyTimerSchema), asyncHandler(controller.extend));
