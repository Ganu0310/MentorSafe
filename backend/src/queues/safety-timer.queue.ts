import { Queue } from "bullmq";
import { redisConnectionOptions } from "./connection";

export type SafetyTimerJob = {
  timerId: string;
  userId: string;
};

export const safetyTimerQueue = redisConnectionOptions
  ? new Queue<SafetyTimerJob, unknown, "timer-expiry">("safety-timers", { connection: redisConnectionOptions })
  : undefined;

// In-memory scheduler fallback for local development without Redis
const inMemoryTimers: Record<string, NodeJS.Timeout> = {};

export function scheduleTimerFallback(timerId: string, delayMs: number, callback: () => Promise<void>) {
  if (inMemoryTimers[timerId]) {
    clearTimeout(inMemoryTimers[timerId]);
  }
  inMemoryTimers[timerId] = setTimeout(async () => {
    try {
      await callback();
    } catch (err) {
      console.error("[InMemoryTimer] Error executing callback:", err);
    } finally {
      delete inMemoryTimers[timerId];
    }
  }, delayMs);
}

export function cancelTimerFallback(timerId: string) {
  if (inMemoryTimers[timerId]) {
    clearTimeout(inMemoryTimers[timerId]);
    delete inMemoryTimers[timerId];
  }
}
