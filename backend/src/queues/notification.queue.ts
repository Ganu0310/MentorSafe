import { Queue } from "bullmq";
import { redisConnectionOptions } from "./connection";
import { NotificationLog } from "../modules/notifications/notification-log.model";
import { logger } from "../config/logger";

export type NotificationJob = {
  notificationId: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  recipient: string;
  subject?: string;
  message: string;
};

export const notificationQueue = redisConnectionOptions
  ? new Queue<NotificationJob, unknown, "deliver">("notifications", { connection: redisConnectionOptions })
  : undefined;

export async function enqueueNotification(input: Omit<NotificationJob, "notificationId"> & {
  userId: string;
  alertId: string;
  contactId: string;
  recipientMasked: string;
}): Promise<boolean> {
  const log = await NotificationLog.create({
    userId: input.userId,
    alertId: input.alertId,
    contactId: input.contactId,
    channel: input.channel,
    recipientMasked: input.recipientMasked,
    provider: input.channel === "EMAIL" ? "email" : input.channel === "WHATSAPP" ? "whatsapp" : "sms",
    status: notificationQueue ? "QUEUED" : "SKIPPED",
    lastErrorCode: notificationQueue ? undefined : "REDIS_NOT_CONFIGURED"
  });
  if (!notificationQueue) {
    logger.warn({ notificationId: log.id }, "Notification skipped because Redis is not configured");
    return false;
  }
  await notificationQueue.add("deliver", {
    notificationId: log.id,
    channel: input.channel,
    recipient: input.recipient,
    subject: input.subject,
    message: input.message
  }, {
    attempts: 5,
    backoff: { type: "exponential", delay: 5_000 },
    removeOnComplete: 500,
    removeOnFail: 1_000
  });
  return true;
}
