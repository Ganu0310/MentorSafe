import { Router } from "express";
import multer from "multer";
import { requireAuth, requireRole, requireVerifiedResponder } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { ApiError } from "../../utils/api-error";
import * as controller from "./responder.controller";
import {
  availabilitySchema,
  nearbyAlertsQuerySchema,
  responderLocationSchema,
  updateResponderSchema,
  verificationDocumentSchema
} from "./responder.schemas";

const allowedMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new ApiError(400, "Only PDF, JPEG, and PNG files are allowed", "INVALID_FILE_TYPE"));
    }
    callback(null, true);
  }
});

export const responderRouter = Router();
responderRouter.use(requireAuth, requireRole("RESPONDER"));
responderRouter.get("/me", asyncHandler(controller.getMe));
responderRouter.patch("/me", validate(updateResponderSchema), asyncHandler(controller.updateMe));
responderRouter.patch("/me/location", validate(responderLocationSchema), asyncHandler(controller.updateLocation));
responderRouter.patch("/me/availability", validate(availabilitySchema), asyncHandler(controller.availability));
responderRouter.post(
  "/me/verification-documents",
  upload.single("document"),
  validate(verificationDocumentSchema),
  asyncHandler(controller.uploadDocument)
);
responderRouter.get("/nearby-alerts", requireVerifiedResponder, validate(nearbyAlertsQuerySchema, "query"), asyncHandler(controller.nearbyAlerts));
