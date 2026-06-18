import { Worker } from "bullmq";
import { connectDatabase, disconnectDatabase } from "../db/mongoose";
import { redisConnectionOptions } from "./connection";
import type { NotificationJob } from "./notification.queue";
import { emailProvider, smsProvider, whatsAppProvider } from "../modules/notifications/providers";
import { NotificationLog } from "../modules/notifications/notification-log.model";
import { logger } from "../config/logger";

async function start(): Promise<void> {
  if (!redisConnectionOptions) throw new Error("REDIS_URL is required to start the worker");
  await connectDatabase();
  const worker = new Worker<NotificationJob, void, "deliver">("notifications", async (job) => {
    const result = job.data.channel === "EMAIL"
      ? await emailProvider.send(job.data.recipient, job.data.subject ?? "MentorSafe emergency alert", job.data.message)
      : job.data.channel === "WHATSAPP"
        ? await whatsAppProvider.send(job.data.recipient, job.data.message)
        : await smsProvider.send(job.data.recipient, job.data.message);
    await NotificationLog.findByIdAndUpdate(job.data.notificationId, {
      status: "SENT",
      provider: result.provider,
      providerMessageId: result.messageId,
      sentAt: new Date(),
      attempts: job.attemptsMade + 1
    });
  }, { connection: redisConnectionOptions, concurrency: 10 });

  const timerWorker = new Worker("safety-timers", async (job) => {
    if (job.name === "timer-expiry") {
      const { triggerTimerExpiry } = await import("../modules/alerts/safety-timer.service");
      await triggerTimerExpiry(job.data.timerId);
    }
  }, { connection: redisConnectionOptions, concurrency: 10 });

  worker.on("failed", (job, error) => {
    if (!job) return;
    void NotificationLog.findByIdAndUpdate(job.data.notificationId, {
      status: "FAILED",
      lastErrorCode: error instanceof Error ? error.name : "DELIVERY_FAILED",
      attempts: job.attemptsMade
    });
    logger.error({ err: error, jobId: job.id }, "Notification delivery failed");
  });

  timerWorker.on("failed", (job, error) => {
    logger.error({ err: error, jobId: job?.id }, "Safety timer execution failed");
  });

  const shutdown = async () => {
    await worker.close();
    await timerWorker.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  logger.info("Notification and Safety Timer workers started");
}

void start().catch((error) => {
  logger.fatal({ err: error }, "Notification worker failed to start");
  process.exit(1);
});
