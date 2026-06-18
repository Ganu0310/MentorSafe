import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { validate } from "../../middleware/validate";
import { requireAuth } from "../../middleware/auth";
import { authRateLimiter } from "../../middleware/security";
import { changePasswordSchema, loginSchema, refreshSchema, registerSchema } from "./auth.schemas";
import * as controller from "./auth.controller";

export const authRouter = Router();

authRouter.post("/register", authRateLimiter, validate(registerSchema), asyncHandler(controller.register));
authRouter.post("/login", authRateLimiter, validate(loginSchema), asyncHandler(controller.login));
authRouter.post("/refresh", authRateLimiter, validate(refreshSchema), asyncHandler(controller.refresh));
authRouter.post("/logout", validate(refreshSchema), asyncHandler(controller.logout));
authRouter.get("/me", requireAuth, asyncHandler(controller.me));
authRouter.post("/change-password", requireAuth, validate(changePasswordSchema), asyncHandler(controller.changePassword));
