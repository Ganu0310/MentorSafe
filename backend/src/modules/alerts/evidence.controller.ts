import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./evidence.service";
import { ApiError } from "../../utils/api-error";
import { writeAuditLog } from "../auditLogs/audit.service";

export async function upload(request: Request, response: Response) {
  if (!request.file) {
    throw new ApiError(400, "Evidence file is required", "FILE_REQUIRED");
  }

  const evidence = await service.uploadEvidence(
    request.params.id as string,
    request.auth!.userId,
    request.file
  );

  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "EVIDENCE_UPLOADED",
    targetType: "Evidence",
    targetId: evidence.id,
    request,
    metadata: { alertId: request.params.id, fileType: evidence.fileType }
  });

  return sendSuccess(response, 201, "Evidence uploaded successfully", evidence);
}

export async function list(request: Request, response: Response) {
  const list = await service.listEvidence(
    request.params.id as string,
    request.auth!.userId,
    request.auth!.role
  );
  return sendSuccess(response, 200, "Evidence attachments list", list);
}
