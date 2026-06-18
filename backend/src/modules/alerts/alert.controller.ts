import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./alert.service";
import { writeAuditLog } from "../auditLogs/audit.service";

const auth = (request: Request) => ({ userId: request.auth!.userId, role: request.auth!.role });

export async function createSos(request: Request, response: Response) {
  const result = await service.createSos(request.auth!.userId, request.body);
  await writeAuditLog({
    ...auth(request),
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "SOS_TRIGGERED",
    targetType: "Alert",
    targetId: result.alert.id,
    request,
    metadata: { severity: result.alert.severity, triggerMode: result.alert.triggerMode }
  });
  return sendSuccess(response, 201, "SOS alert created", {
    alertId: result.alert.id,
    status: result.alert.status,
    createdAt: result.alert.createdAt,
    nearbyRespondersNotified: result.nearbyRespondersNotified,
    trustedContactsQueued: result.trustedContactsQueued
  });
}

export async function active(request: Request, response: Response) {
  return sendSuccess(response, 200, "Active alert scope", await service.getActive(auth(request)));
}

export async function location(request: Request, response: Response) {
  const alert = await service.updateLocation(request.auth!.userId, request.params.id as string, request.body.location);
  return sendSuccess(response, 200, "Location updated", alert);
}

export async function cancel(request: Request, response: Response) {
  const alert = await service.cancelAlert(request.auth!.userId, request.params.id as string, request.body.reason);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_CANCELLED",
    targetType: "Alert",
    targetId: alert.id,
    request
  });
  return sendSuccess(response, 200, "Alert cancelled", alert);
}

export async function accept(request: Request, response: Response) {
  const alert = await service.acceptAlert(request.auth!.userId, request.params.id as string);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_ACCEPTED",
    targetType: "Alert",
    targetId: alert.id,
    request
  });
  return sendSuccess(response, 200, "Alert accepted", alert);
}

export async function decline(request: Request, response: Response) {
  await service.declineAlert(request.auth!.userId, request.params.id as string);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_DECLINED",
    targetType: "Alert",
    targetId: request.params.id as string,
    request
  });
  return sendSuccess(response, 200, "Alert declined", {});
}

export async function status(request: Request, response: Response) {
  const alert = await service.updateStatus(auth(request), request.params.id as string, request.body.status, request.body.note);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_STATUS_UPDATED",
    targetType: "Alert",
    targetId: alert.id,
    request,
    metadata: { status: alert.status }
  });
  return sendSuccess(response, 200, "Alert status updated", alert);
}

export async function close(request: Request, response: Response) {
  const alert = await service.closeAlert(auth(request), request.params.id as string, request.body.reason);
  await writeAuditLog({
    actorId: request.auth!.userId,
    actorRole: request.auth!.role,
    action: "ALERT_CLOSED",
    targetType: "Alert",
    targetId: alert.id,
    request
  });
  return sendSuccess(response, 200, "Alert closed", alert);
}

export async function history(request: Request, response: Response) {
  return sendSuccess(response, 200, "Alert history", await service.history(auth(request), request.query as never));
}
