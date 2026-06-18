import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import path from "path";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { authRouter } from "./modules/auth/auth.routes";
import { userRouter } from "./modules/users/user.routes";
import { contactRouter } from "./modules/contacts/contact.routes";
import { alertRouter } from "./modules/alerts/alert.routes";
import { responderRouter } from "./modules/responders/responder.routes";
import { safetyResourceRouter } from "./modules/safetyResources/safety-resource.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { notificationRouter } from "./modules/notifications/notification.routes";
import { safeWalkRouter } from "./modules/alerts/safe-walk.routes";
import { safetyTimerRouter } from "./modules/alerts/safety-timer.routes";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { openApiDocument } from "./docs/openapi";

export const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.clientUrls.includes(origin)) return callback(null, true);
    callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "64kb" }));
app.use(cookieParser());
app.use(morgan("combined", { stream: { write: (message) => logger.info(message.trim()) } }));
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

app.get("/health", (_request, response) => {
  response.json({ success: true, message: "MentorSafe API is running", data: { status: "ok" } });
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.get("/openapi.json", (_request, response) => response.json(openApiDocument));

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/contacts", contactRouter);
app.use("/api/v1/alerts", alertRouter);
app.use("/api/v1/responders", responderRouter);
app.use("/api/v1/safety-resources", safetyResourceRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/notifications", notificationRouter);
app.use("/api/v1/safe-walk", safeWalkRouter);
app.use("/api/v1/safety-timer", safetyTimerRouter);

app.use(notFoundHandler);
app.use(errorHandler);
