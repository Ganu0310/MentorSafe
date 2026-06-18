import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { updateProfileSchema } from "./user.schemas";
import * as controller from "./user.controller";

export const userRouter = Router();
userRouter.use(requireAuth, requireRole("USER"));
userRouter.get("/me/profile", asyncHandler(controller.getProfile));
userRouter.patch("/me/profile", validate(updateProfileSchema), asyncHandler(controller.updateProfile));
