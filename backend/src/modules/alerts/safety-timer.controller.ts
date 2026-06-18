import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./safety-timer.service";
import { writeAuditLog } from "../auditLogs/audit.service";

export async function start(request: Request, response: Response) {
  const timer = await service.startSafetyTimer(request.auth!.userId, request.body);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFETY_TIMER_STARTED",
    targetType: "SafetyTimer",
    targetId: timer.id,
    request,
    metadata: { durationMs: timer.durationMs }
  });
  return sendSuccess(response, 201, "Safety timer started", timer);
}

export async function stop(request: Request, response: Response) {
  const timer = await service.stopSafetyTimer(request.auth!.userId, request.body.pin);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFETY_TIMER_STOPPED",
    targetType: "SafetyTimer",
    targetId: timer.id,
    request
  });
  return sendSuccess(response, 200, "Safety timer stopped successfully", timer);
}

export async function extend(request: Request, response: Response) {
  const timer = await service.extendSafetyTimer(request.auth!.userId, request.body);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFETY_TIMER_EXTENDED",
    targetType: "SafetyTimer",
    targetId: timer.id,
    request,
    metadata: { additionalMs: request.body.additionalMs }
  });
  return sendSuccess(response, 200, "Safety timer extended successfully", timer);
}

export async function active(request: Request, response: Response) {
  const timer = await service.getActiveSafetyTimer(request.auth!.userId);
  return sendSuccess(response, 200, "Active safety timer countdown", timer);
}
