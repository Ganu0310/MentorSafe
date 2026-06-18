import bcrypt from "bcryptjs";
import { SafetyTimer } from "./safety-timer.model";
import { User } from "../users/user.model";
import { ApiError } from "../../utils/api-error";
import { createSos } from "./alert.service";
import { createInAppNotification } from "../notifications/notification.service";
import {
  safetyTimerQueue,
  scheduleTimerFallback,
  cancelTimerFallback
} from "../../queues/safety-timer.queue";
import { emitToRoom } from "../../sockets/socket.service";

export async function startSafetyTimer(userId: string, input: {
  durationMs: number;
  pin: string;
}) {
  const user = await User.findById(userId).select("status").lean();
  if (!user || user.status !== "ACTIVE") {
    throw new ApiError(403, "Account cannot start a safety timer", "ACCOUNT_UNAVAILABLE");
  }

  // Enforce only one active timer per user
  const existing = await SafetyTimer.findOne({ userId, status: { $in: ["ACTIVE", "WARNING"] } });
  if (existing) {
    throw new ApiError(409, "User already has an active safety timer", "SAFETY_TIMER_ALREADY_ACTIVE");
  }

  // Hash the 4-digit PIN
  const hashedPin = await bcrypt.hash(input.pin, 10);
  const expiresAt = new Date(Date.now() + input.durationMs);

  const timer = await SafetyTimer.create({
    userId,
    durationMs: input.durationMs,
    expiresAt,
    status: "ACTIVE",
    hashedPin
  });

  // Schedule expiry
  if (safetyTimerQueue) {
    const job = await safetyTimerQueue.add(
      "timer-expiry",
      { timerId: timer.id, userId },
      { delay: input.durationMs }
    );
    timer.bullJobId = job.id;
    await timer.save();
  } else {
    // Local memory scheduler fallback
    scheduleTimerFallback(timer.id, input.durationMs, async () => {
      await triggerTimerExpiry(timer.id);
    });
  }

  emitToRoom(`user:${userId}`, "safety_timer:started", {
    timerId: timer.id,
    expiresAt: timer.expiresAt,
    status: timer.status
  });

  return timer;
}

export async function stopSafetyTimer(userId: string, pin: string) {
  const timer = await SafetyTimer.findOne({ userId, status: { $in: ["ACTIVE", "WARNING"] } });
  if (!timer) throw new ApiError(404, "No active safety timer found", "SAFETY_TIMER_NOT_ACTIVE");

  // Verify PIN
  const isValid = await bcrypt.compare(pin, timer.hashedPin);
  if (!isValid) throw new ApiError(400, "Invalid safety PIN", "INVALID_PIN");

  timer.status = "COMPLETED";
  await timer.save();

  // Cancel delayed trigger
  if (safetyTimerQueue && timer.bullJobId) {
    try {
      const job = await safetyTimerQueue.getJob(timer.bullJobId);
      if (job) await job.remove();
    } catch (err) {
      // Job might already be processing or gone
    }
  } else {
    cancelTimerFallback(timer.id);
  }

  emitToRoom(`user:${userId}`, "safety_timer:stopped", {
    timerId: timer.id,
    status: "COMPLETED"
  });

  return timer;
}

export async function extendSafetyTimer(userId: string, input: {
  additionalMs: number;
  pin: string;
}) {
  const timer = await SafetyTimer.findOne({ userId, status: { $in: ["ACTIVE", "WARNING"] } });
  if (!timer) throw new ApiError(404, "No active safety timer found", "SAFETY_TIMER_NOT_ACTIVE");

  // Verify PIN
  const isValid = await bcrypt.compare(input.pin, timer.hashedPin);
  if (!isValid) throw new ApiError(400, "Invalid safety PIN", "INVALID_PIN");

  const newDurationMs = timer.durationMs + input.additionalMs;
  const newExpiresAt = new Date(timer.expiresAt.getTime() + input.additionalMs);

  timer.durationMs = newDurationMs;
  timer.expiresAt = newExpiresAt;
  timer.status = "ACTIVE"; // reset to active if it was warning
  await timer.save();

  // Cancel old delayed trigger and schedule new one
  if (safetyTimerQueue) {
    if (timer.bullJobId) {
      try {
        const job = await safetyTimerQueue.getJob(timer.bullJobId);
        if (job) await job.remove();
      } catch (err) {}
    }
    const delay = newExpiresAt.getTime() - Date.now();
    const job = await safetyTimerQueue.add(
      "timer-expiry",
      { timerId: timer.id, userId },
      { delay: Math.max(0, delay) }
    );
    timer.bullJobId = job.id;
    await timer.save();
  } else {
    const delay = newExpiresAt.getTime() - Date.now();
    scheduleTimerFallback(timer.id, Math.max(0, delay), async () => {
      await triggerTimerExpiry(timer.id);
    });
  }

  emitToRoom(`user:${userId}`, "safety_timer:extended", {
    timerId: timer.id,
    expiresAt: timer.expiresAt,
    status: timer.status
  });

  return timer;
}

export async function triggerTimerExpiry(timerId: string) {
  const timer = await SafetyTimer.findById(timerId);
  if (!timer || !["ACTIVE", "WARNING"].includes(timer.status)) return;

  timer.status = "EXPIRED";
  await timer.save();

  emitToRoom(`user:${timer.userId.toString()}`, "safety_timer:expired", {
    timerId: timer.id,
    status: "EXPIRED"
  });

  // Create in-app notification
  await createInAppNotification({
    userId: timer.userId.toString(),
    title: "Safety Timer Expired",
    message: "Your safety timer expired without check-in. Emergency SOS has been triggered.",
    type: "TIMER_EXPIRED"
  });

  // Auto trigger SOS Alert!
  // Fallback default coordinates if user is offline or not sending coordinates
  await createSos(timer.userId.toString(), {
    triggerMode: "INSTANT",
    location: {
      latitude: 0,
      longitude: 0,
      capturedAt: new Date().toISOString()
    },
    addressText: "Safety Check-in Timer Expiration Alert",
    severity: "CRITICAL"
  });
}

export async function getActiveSafetyTimer(userId: string) {
  return SafetyTimer.findOne({ userId, status: { $in: ["ACTIVE", "WARNING"] } }).lean();
}
