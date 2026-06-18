import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { env } from "../config/env";
import { verifyAccessToken } from "../modules/auth/token.service";
import { logger } from "../config/logger";
import { setSocketServer } from "./socket.service";
import { Alert, activeAlertStatuses } from "../modules/alerts/alert.model";
import { ResponderProfile } from "../modules/responders/responder-profile.model";

export function initializeSocketGateway(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.clientUrls, credentials: true },
    transports: ["websocket", "polling"]
  });

  io.use((socket, next) => {
    try {
      const bearer = socket.handshake.auth.token ??
        socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");
      if (!bearer) return next(new Error("AUTH_REQUIRED"));
      socket.data.auth = verifyAccessToken(bearer);
      next();
    } catch {
      next(new Error("AUTH_REQUIRED"));
    }
  });

  io.on("connection", (socket) => {
    const auth = socket.data.auth as ReturnType<typeof verifyAccessToken>;
    void socket.join(`user:${auth.sub}`);
    if (auth.role === "RESPONDER") void socket.join(`responder:${auth.sub}`);

    socket.on("admin:join", (cityId?: string) => {
      if (auth.role === "SUPPORT_ADMIN" || auth.role === "SUPER_ADMIN") {
        void socket.join(`admin:city:${cityId || "global"}`);
      }
    });

    socket.on("alert:subscribe", async (alertId: string, acknowledge?: (result: unknown) => void) => {
      try {
        const filter = auth.role === "USER"
          ? { _id: alertId, userId: auth.sub, status: { $in: activeAlertStatuses } }
          : auth.role === "RESPONDER"
            ? { _id: alertId, assignedResponderId: auth.sub, status: { $in: activeAlertStatuses } }
            : { _id: alertId, status: { $in: activeAlertStatuses } };
        const allowed = await Alert.exists(filter);
        if (!allowed) throw new Error("FORBIDDEN");
        await socket.join(`alert:${alertId}`);
        acknowledge?.({ success: true });
      } catch {
        acknowledge?.({ success: false, code: "FORBIDDEN" });
      }
    });

    socket.on("responder:availability_update", async (status: string) => {
      if (auth.role !== "RESPONDER" || !["AVAILABLE", "BUSY", "OFFLINE"].includes(status)) return;
      const updated = await ResponderProfile.findOneAndUpdate(
        { userId: auth.sub, verificationStatus: "VERIFIED" },
        { availabilityStatus: status },
        { new: true }
      );
      if (updated) {
        io.to("admin:city:global").emit("responder:availability_changed", {
          responderId: auth.sub,
          availabilityStatus: status,
          updatedAt: new Date().toISOString()
        });
      }
    });

    socket.on("error", (error) => logger.warn({ err: error, socketId: socket.id }, "Socket error"));
  });

  setSocketServer(io);
  return io;
}
