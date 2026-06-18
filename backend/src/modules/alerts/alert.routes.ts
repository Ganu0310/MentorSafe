import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import { requireAuth, requireRole, requireVerifiedResponder } from "../../middleware/auth";
import { sosRateLimiter } from "../../middleware/security";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { objectIdSchema } from "../../utils/object-id";
import * as controller from "./alert.controller";
import * as evidenceController from "./evidence.controller";
import {
  cancelAlertSchema,
  closeAlertSchema,
  createSosSchema,
  historyQuerySchema,
  locationUpdateSchema,
  statusUpdateSchema
} from "./alert.schemas";

export const alertRouter = Router();
const idParams = z.object({ id: objectIdSchema });
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

alertRouter.use(requireAuth);
alertRouter.post("/sos", requireRole("USER"), sosRateLimiter, validate(createSosSchema), asyncHandler(controller.createSos));
alertRouter.get("/active", asyncHandler(controller.active));
alertRouter.get("/history", requireRole("USER", "RESPONDER", "SUPPORT_ADMIN", "SUPER_ADMIN"), validate(historyQuerySchema, "query"), asyncHandler(controller.history));
alertRouter.patch("/:id/location", requireRole("USER"), validate(idParams, "params"), validate(locationUpdateSchema), asyncHandler(controller.location));
alertRouter.patch("/:id/cancel", requireRole("USER"), validate(idParams, "params"), validate(cancelAlertSchema), asyncHandler(controller.cancel));
alertRouter.post("/:id/accept", requireRole("RESPONDER"), requireVerifiedResponder, validate(idParams, "params"), asyncHandler(controller.accept));
alertRouter.post("/:id/decline", requireRole("RESPONDER"), requireVerifiedResponder, validate(idParams, "params"), asyncHandler(controller.decline));
alertRouter.patch("/:id/status", requireRole("RESPONDER", "SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), validate(statusUpdateSchema), asyncHandler(controller.status));
alertRouter.post("/:id/close", validate(idParams, "params"), validate(closeAlertSchema), asyncHandler(controller.close));

alertRouter.post("/:id/evidence", validate(idParams, "params"), upload.single("file"), asyncHandler(evidenceController.upload));
alertRouter.get("/:id/evidence", validate(idParams, "params"), asyncHandler(evidenceController.list));

