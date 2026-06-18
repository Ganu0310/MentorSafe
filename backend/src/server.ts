import { createServer } from "node:http";
import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { connectDatabase, disconnectDatabase } from "./db/mongoose";
import { initializeSocketGateway } from "./sockets/gateway";

async function start(): Promise<void> {
  await connectDatabase();
  const httpServer = createServer(app);
  const io = initializeSocketGateway(httpServer);

  httpServer.listen(env.PORT, () => {
    logger.info({ port: env.PORT, environment: env.NODE_ENV }, "MentorSafe API started");
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "Graceful shutdown started");
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await io.close();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

void start().catch((error) => {
  logger.fatal({ err: error }, "Server failed to start");
  process.exit(1);
});
