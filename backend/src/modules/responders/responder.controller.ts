import type { Request, Response } from "express";
import { ApiError } from "../../utils/api-error";
import { sendSuccess } from "../../utils/response";
import * as service from "./responder.service";
import { writeAuditLog } from "../auditLogs/audit.service";

export async function getMe(request: Request, response: Response) {
  return sendSuccess(response, 200, "Responder profile", await service.getProfile(request.auth!.userId));
}
export async function updateMe(request: Request, response: Response) {
  return sendSuccess(response, 200, "Responder profile updated", await service.updateProfile(request.auth!.userId, request.body));
}
export async function updateLocation(request: Request, response: Response) {
  return sendSuccess(response, 200, "Responder location updated", await service.updateLocation(
    request.auth!.userId,
    request.body.latitude,
    request.body.longitude
  ));
}
export async function availability(request: Request, response: Response) {
  return sendSuccess(response, 200, "Availability updated", await service.setAvailability(request.auth!.userId, request.body.status));
}
export async function nearbyAlerts(request: Request, response: Response) {
  return sendSuccess(response, 200, "Nearby active alerts", await service.nearbyAlerts(
    request.auth!.userId,
    request.query.radiusKm as unknown as number | undefined
  ));
}
export async function uploadDocument(request: Request, response: Response) {
  if (!request.file) throw new ApiError(400, "Verification document file is required", "FILE_REQUIRED");
  const document = await service.uploadVerificationDocument(
    request.auth!.userId,
    request.file,
    request.body.documentType,
    request.body.expiresAt
  );
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "VERIFICATION_DOCUMENT_UPLOADED",
    targetType: "VerificationDocument",
    targetId: document.id,
    request,
    metadata: { documentType: document.documentType }
  });
  return sendSuccess(response, 201, "Verification document uploaded", document);
}
