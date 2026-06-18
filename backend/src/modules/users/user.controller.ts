import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as userService from "./user.service";
import { writeAuditLog } from "../auditLogs/audit.service";

export async function getProfile(request: Request, response: Response) {
  return sendSuccess(response, 200, "Safety profile", await userService.getProfile(request.auth!.userId));
}

export async function updateProfile(request: Request, response: Response) {
  const profile = await userService.updateProfile(request.auth!.userId, request.body);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "USER_PROFILE_UPDATED",
    targetType: "User",
    targetId: request.auth!.userId,
    request
  });
  return sendSuccess(response, 200, "Safety profile updated", profile);
}
