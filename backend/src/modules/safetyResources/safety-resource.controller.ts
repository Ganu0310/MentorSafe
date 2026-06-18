import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./safety-resource.service";
import { writeAuditLog } from "../auditLogs/audit.service";

export async function list(request: Request, response: Response) {
  return sendSuccess(response, 200, "Verified safety resources", await service.listVerified(request.query as never));
}
export async function nearby(request: Request, response: Response) {
  return sendSuccess(response, 200, "Nearby verified safety resources", await service.nearby(request.query as never));
}
export async function create(request: Request, response: Response) {
  const resource = await service.create(request.body, request.auth!.userId);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFETY_RESOURCE_CREATED",
    targetType: "SafetyResource",
    targetId: resource.id,
    request,
    metadata: { verificationStatus: resource.verificationStatus }
  });
  return sendSuccess(response, 201, "Safety resource created", resource);
}
export async function update(request: Request, response: Response) {
  const resource = await service.update(request.params.id as string, request.body, request.auth!.userId);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFETY_RESOURCE_UPDATED",
    targetType: "SafetyResource",
    targetId: resource.id,
    request,
    metadata: { verificationStatus: resource.verificationStatus }
  });
  return sendSuccess(response, 200, "Safety resource updated", resource);
}
export async function remove(request: Request, response: Response) {
  const resource = await service.deactivate(request.params.id as string);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SAFETY_RESOURCE_DEACTIVATED",
    targetType: "SafetyResource",
    targetId: resource.id,
    request
  });
  return sendSuccess(response, 200, "Safety resource deactivated", resource);
}
