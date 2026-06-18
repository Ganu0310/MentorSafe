import { Notification } from "./notification.model";
import { pagination } from "../../utils/pagination";
import { ApiError } from "../../utils/api-error";
import { emitToRoom } from "../../sockets/socket.service";

export async function listNotifications(userId: string, query: { page: number; limit: number; isRead?: boolean }) {
  const filter: Record<string, unknown> = { userId };
  if (query.isRead !== undefined) filter.isRead = query.isRead;
  const { skip, limit } = pagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter)
  ]);
  return { items, page: query.page, limit, total, pages: Math.ceil(total / limit) };
}

export async function markAsRead(userId: string, notificationId: string) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found", "NOTIFICATION_NOT_FOUND");
  return notification;
}

export async function markAllAsRead(userId: string) {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
}

export async function createInAppNotification(input: {
  userId: string;
  title: string;
  message: string;
  type: string;
  alertId?: string;
}) {
  const notification = await Notification.create(input);
  emitToRoom(`user:${input.userId}`, "notification:received", notification);
  return notification;
}
