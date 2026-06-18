import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./safe-walk.service";
import { writeAuditLog } from "../auditLogs/audit.service";

export async function start(request: Request, response: Response) {
  const safeWalk = await service.startSafeWalk(request.auth!.userId, request.body);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFE_WALK_STARTED",
    targetType: "SafeWalk",
    targetId: safeWalk.id,
    request
  });
  return sendSuccess(response, 201, "Safe Walk started", safeWalk);
}

export async function updateLocation(request: Request, response: Response) {
  const safeWalk = await service.updateSafeWalkLocation(request.auth!.userId, request.body);
  return sendSuccess(response, 200, "Safe Walk location updated", safeWalk);
}

export async function complete(request: Request, response: Response) {
  const safeWalk = await service.completeSafeWalk(request.auth!.userId);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFE_WALK_COMPLETED",
    targetType: "SafeWalk",
    targetId: safeWalk.id,
    request
  });
  return sendSuccess(response, 200, "Safe Walk completed successfully", safeWalk);
}

export async function cancel(request: Request, response: Response) {
  const safeWalk = await service.cancelSafeWalk(request.auth!.userId);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFE_WALK_CANCELLED",
    targetType: "SafeWalk",
    targetId: safeWalk.id,
    request
  });
  return sendSuccess(response, 200, "Safe Walk cancelled", safeWalk);
}

export async function escalate(request: Request, response: Response) {
  const result = await service.escalateSafeWalk(request.auth!.userId, request.body.currentCoords);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFE_WALK_ESCALATED",
    targetType: "SafeWalk",
    targetId: result.safeWalk.id,
    request
  });
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SOS_TRIGGERED",
    targetType: "Alert",
    targetId: result.alert.id,
    request,
    metadata: { severity: "HIGH", triggerMode: "INSTANT", reason: "SAFE_WALK_ESCALATION" }
  });
  return sendSuccess(response, 201, "Safe Walk escalated to emergency SOS", result);
}

export async function active(request: Request, response: Response) {
  const safeWalk = await service.getActiveSafeWalk(request.auth!.userId);
  return sendSuccess(response, 200, "Active Safe Walk journey", safeWalk);
}
