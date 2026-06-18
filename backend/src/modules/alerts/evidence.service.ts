import { Evidence } from "./evidence.model";
import { Alert, activeAlertStatuses } from "./alert.model";
import { documentStorage } from "../responders/storage.service";
import { ApiError } from "../../utils/api-error";
import { emitToRoom } from "../../sockets/socket.service";

export async function uploadEvidence(alertId: string, userId: string, file: Express.Multer.File) {
  const alert = await Alert.findById(alertId);
  if (!alert) throw new ApiError(404, "Alert not found", "ALERT_NOT_FOUND");

  // Determine file type
  let fileType: "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT" = "DOCUMENT";
  if (file.mimetype.startsWith("image/")) {
    fileType = "IMAGE";
  } else if (file.mimetype.startsWith("audio/")) {
    fileType = "AUDIO";
  } else if (file.mimetype.startsWith("video/")) {
    fileType = "VIDEO";
  }

  // Upload file using documentStorage helper
  const storedFile = await documentStorage.upload(file, alertId);

  const evidence = await Evidence.create({
    alertId,
    uploadedBy: userId,
    fileType,
    filePath: storedFile.key, // stored path
    fileSize: file.size,
    mimeType: file.mimetype,
    capturedAt: new Date()
  });

  // Emit event to alert room
  const eventPayload = {
    evidenceId: evidence.id,
    alertId,
    uploadedBy: userId,
    fileType,
    filePath: evidence.filePath,
    capturedAt: evidence.capturedAt
  };
  emitToRoom(`alert:${alertId}`, "evidence:added", eventPayload);

  return evidence;
}

export async function listEvidence(alertId: string, userId: string, userRole: string) {
  const alert = await Alert.findById(alertId).lean();
  if (!alert) throw new ApiError(404, "Alert not found", "ALERT_NOT_FOUND");

  // Enforce access control
  const isOwner = alert.userId.toString() === userId;
  const isAssigned = alert.assignedResponderId?.toString() === userId;
  const isAdmin = ["SUPPORT_ADMIN", "SUPER_ADMIN"].includes(userRole);

  if (!isOwner && !isAssigned && !isAdmin) {
    throw new ApiError(403, "Access forbidden to this incident evidence list", "FORBIDDEN");
  }

  return Evidence.find({ alertId }).sort({ capturedAt: 1 }).lean();
}
