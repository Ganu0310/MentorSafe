import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./admin.service";
import { writeAuditLog } from "../auditLogs/audit.service";

export async function dashboard(_request: Request, response: Response) {
  return sendSuccess(response, 200, "Admin dashboard", await service.dashboard());
}
export async function alerts(request: Request, response: Response) {
  return sendSuccess(response, 200, "Admin alerts", await service.listAlerts(request.query as never));
}
export async function pendingResponders(_request: Request, response: Response) {
  return sendSuccess(response, 200, "Pending responder verifications", await service.pendingResponders());
}
export async function verifiedResponders(_request: Request, response: Response) {
  return sendSuccess(response, 200, "Verified responders", await service.verifiedResponders());
}
export async function verifyResponder(request: Request, response: Response) {
  const profile = await service.verifyResponder(
    request.params.id as string,
    request.auth!.userId,
    request.body.decision,
    request.body.reason
  );
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "RESPONDER_VERIFICATION_DECIDED",
    targetType: "ResponderProfile",
    targetId: profile.id,
    request,
    metadata: { decision: request.body.decision, reason: request.body.reason }
  });
  return sendSuccess(response, 200, "Responder verification updated", profile);
}
export async function users(request: Request, response: Response) {
  return sendSuccess(response, 200, "Users", await service.listUsers(request.query as never));
}
export async function userStatus(request: Request, response: Response) {
  const user = await service.updateUserStatus(
    request.params.id as string,
    request.body.status,
    request.auth!.userId,
    request.auth!.role as "SUPPORT_ADMIN" | "SUPER_ADMIN"
  );
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "USER_STATUS_UPDATED",
    targetType: "User",
    targetId: user.id,
    request,
    metadata: { status: user.status }
  });
  return sendSuccess(response, 200, "User status updated", user);
}
export async function reports(request: Request, response: Response) {
  return sendSuccess(response, 200, "Reports", await service.reports(request.query.from as string, request.query.to as string));
}
export async function auditLogs(request: Request, response: Response) {
  return sendSuccess(response, 200, "Audit logs", await service.auditLogs(request.query as never));
}

export async function activeIncidents(_request: Request, response: Response) {
  return sendSuccess(response, 200, "Active incidents", await service.getActiveIncidents());
}

export async function incidentDetails(request: Request, response: Response) {
  return sendSuccess(response, 200, "Incident details", await service.getIncidentDetails(request.params.id as string));
}

export async function assignResponder(request: Request, response: Response) {
  const alert = await service.assignResponder(
    request.params.id as string,
    request.body.responderId as string
  );
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_RESPONDER_ASSIGNED_BY_ADMIN",
    targetType: "Alert",
    targetId: alert.id,
    request,
    metadata: { responderId: request.body.responderId }
  });
  return sendSuccess(response, 200, "Responder assigned to incident", alert);
}

export async function incidentStatus(request: Request, response: Response) {
  const alert = await service.updateIncidentStatus(
    request.params.id as string,
    request.body.status,
    request.body.note,
    { userId: request.auth!.userId, role: request.auth!.role as any }
  );
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_STATUS_UPDATED_BY_ADMIN",
    targetType: "Alert",
    targetId: alert.id,
    request,
    metadata: { status: request.body.status, note: request.body.note }
  });
  return sendSuccess(response, 200, "Incident status updated", alert);
}

export async function closeIncident(request: Request, response: Response) {
  const alert = await service.closeIncident(
    request.params.id as string,
    request.body.reason,
    { userId: request.auth!.userId, role: request.auth!.role as any }
  );
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_CLOSED_BY_ADMIN",
    targetType: "Alert",
    targetId: alert.id,
    request,
    metadata: { closureReason: request.body.reason }
  });
  return sendSuccess(response, 200, "Incident closed by admin", alert);
}
