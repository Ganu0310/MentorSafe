import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { objectIdSchema } from "../../utils/object-id";
import * as controller from "./safety-resource.controller";
import {
  createResourceSchema,
  listResourcesQuerySchema,
  nearbyResourcesQuerySchema,
  updateResourceSchema
} from "./safety-resource.schemas";

export const safetyResourceRouter = Router();
const idParams = z.object({ id: objectIdSchema });

safetyResourceRouter.get("/", validate(listResourcesQuerySchema, "query"), asyncHandler(controller.list));
safetyResourceRouter.get("/nearby", validate(nearbyResourcesQuerySchema, "query"), asyncHandler(controller.nearby));
safetyResourceRouter.post("/admin", requireAuth, requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(createResourceSchema), asyncHandler(controller.create));
safetyResourceRouter.patch("/admin/:id", requireAuth, requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), validate(updateResourceSchema), asyncHandler(controller.update));
safetyResourceRouter.delete("/admin/:id", requireAuth, requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), asyncHandler(controller.remove));
