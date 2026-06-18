import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { objectIdSchema } from "../../utils/object-id";
import * as controller from "./admin.controller";
import {
  alertListQuerySchema,
  listQuerySchema,
  reportQuerySchema,
  updateUserStatusSchema,
  verifyResponderSchema,
  assignResponderSchema,
  incidentStatusSchema,
  closeIncidentSchema
} from "./admin.schemas";

export const adminRouter = Router();
const idParams = z.object({ id: objectIdSchema });

adminRouter.use(requireAuth);
adminRouter.get("/dashboard", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), asyncHandler(controller.dashboard));
adminRouter.get("/alerts", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(alertListQuerySchema, "query"), asyncHandler(controller.alerts));
adminRouter.get("/responders/pending", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), asyncHandler(controller.pendingResponders));
adminRouter.get("/responders/verified", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), asyncHandler(controller.verifiedResponders));
adminRouter.patch("/responders/:id/verify", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), validate(verifyResponderSchema), asyncHandler(controller.verifyResponder));
adminRouter.get("/users", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(listQuerySchema, "query"), asyncHandler(controller.users));
adminRouter.patch("/users/:id/status", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), validate(updateUserStatusSchema), asyncHandler(controller.userStatus));
adminRouter.get("/reports", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(reportQuerySchema, "query"), asyncHandler(controller.reports));
adminRouter.get("/audit-logs", requireRole("SUPER_ADMIN"), validate(listQuerySchema, "query"), asyncHandler(controller.auditLogs));

adminRouter.get("/incidents/active", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), asyncHandler(controller.activeIncidents));
adminRouter.get("/incidents/:id", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), asyncHandler(controller.incidentDetails));
adminRouter.patch("/incidents/:id/assign-responder", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), validate(assignResponderSchema), asyncHandler(controller.assignResponder));
adminRouter.patch("/incidents/:id/status", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), validate(incidentStatusSchema), asyncHandler(controller.incidentStatus));
adminRouter.post("/incidents/:id/close", requireRole("SUPPORT_ADMIN", "SUPER_ADMIN"), validate(idParams, "params"), validate(closeIncidentSchema), asyncHandler(controller.closeIncident));
