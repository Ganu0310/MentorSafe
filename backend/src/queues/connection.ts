import type { ConnectionOptions } from "bullmq";
import { env } from "../config/env";

function parseRedisUrl(value: string): ConnectionOptions {
  const url = new URL(value);
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username || undefined,
    password: url.password || undefined,
    db: url.pathname.length > 1 ? Number(url.pathname.slice(1)) : 0,
    ...(url.protocol === "rediss:" ? { tls: {} } : {}),
    maxRetriesPerRequest: null
  };
}

export const redisConnectionOptions = env.REDIS_URL ? parseRedisUrl(env.REDIS_URL) : undefined;
