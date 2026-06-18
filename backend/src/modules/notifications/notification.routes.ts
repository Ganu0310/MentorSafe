import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { objectIdSchema } from "../../utils/object-id";
import * as controller from "./notification.controller";
import { listNotificationsQuerySchema } from "./notification.schemas";

export const notificationRouter = Router();
const idParams = z.object({ id: objectIdSchema });

notificationRouter.use(requireAuth);
notificationRouter.get("/", validate(listNotificationsQuerySchema, "query"), asyncHandler(controller.list));
notificationRouter.post("/read-all", asyncHandler(controller.readAll));
notificationRouter.patch("/:id/read", validate(idParams, "params"), asyncHandler(controller.read));
