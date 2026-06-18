import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import * as controller from "./safe-walk.controller";
import {
  startSafeWalkSchema,
  updateSafeWalkLocationSchema
} from "./alert-extra.schemas";

export const safeWalkRouter = Router();

safeWalkRouter.use(requireAuth);
safeWalkRouter.post("/", validate(startSafeWalkSchema), asyncHandler(controller.start));
safeWalkRouter.get("/active", asyncHandler(controller.active));
safeWalkRouter.patch("/active/location", validate(updateSafeWalkLocationSchema), asyncHandler(controller.updateLocation));
safeWalkRouter.post("/active/complete", asyncHandler(controller.complete));
safeWalkRouter.post("/active/cancel", asyncHandler(controller.cancel));
safeWalkRouter.post("/active/escalate", asyncHandler(controller.escalate));
