import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./notification.service";

export async function list(request: Request, response: Response) {
  return sendSuccess(response, 200, "Notifications list", await service.listNotifications(request.auth!.userId, request.query as any));
}

export async function read(request: Request, response: Response) {
  return sendSuccess(response, 200, "Notification marked as read", await service.markAsRead(request.auth!.userId, request.params.id as string));
}

export async function readAll(request: Request, response: Response) {
  await service.markAllAsRead(request.auth!.userId);
  return sendSuccess(response, 200, "All notifications marked as read", {});
}
