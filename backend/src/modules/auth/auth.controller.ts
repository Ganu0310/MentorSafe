import type { Request, Response } from "express";
import { env } from "../../config/env";
import { sendSuccess } from "../../utils/response";
import * as authService from "./auth.service";
import { User } from "../users/user.model";
import { ApiError } from "../../utils/api-error";

function clientContext(request: Request) {
  return { ip: request.ip, userAgent: request.get("user-agent") };
}

function setRefreshCookie(response: Response, refreshToken: string, expiresAt: Date) {
  response.cookie(env.REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
    expires: expiresAt,
    path: "/api/v1/auth"
  });
}

function tokenResponse(result: Awaited<ReturnType<typeof authService.login>>) {
  return {
    user: result.user,
    accessToken: result.accessToken,
    accessTokenExpiresIn: env.ACCESS_TOKEN_EXPIRES_IN
  };
}

export async function register(request: Request, response: Response) {
  const result = await authService.register(request.body, clientContext(request));
  setRefreshCookie(response, result.refreshToken, result.refreshExpiresAt);
  return sendSuccess(response, 201, "Account registered", tokenResponse(result));
}

export async function login(request: Request, response: Response) {
  const result = await authService.login(request.body.identifier, request.body.password, clientContext(request));
  setRefreshCookie(response, result.refreshToken, result.refreshExpiresAt);
  return sendSuccess(response, 200, "Login successful", tokenResponse(result));
}

export async function refresh(request: Request, response: Response) {
  const rawToken = request.cookies?.[env.REFRESH_COOKIE_NAME] ?? request.body.refreshToken;
  if (!rawToken) throw new ApiError(401, "Refresh token is required", "REFRESH_TOKEN_REQUIRED");
  const result = await authService.rotateRefreshToken(rawToken, clientContext(request));
  setRefreshCookie(response, result.refreshToken, result.refreshExpiresAt);
  return sendSuccess(response, 200, "Token refreshed", tokenResponse(result));
}

export async function logout(request: Request, response: Response) {
  const rawToken = request.cookies?.[env.REFRESH_COOKIE_NAME] ?? request.body.refreshToken;
  await authService.logout(rawToken);
  response.clearCookie(env.REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });
  return sendSuccess(response, 200, "Logout successful", {});
}

export async function me(request: Request, response: Response) {
  const user = await User.findById(request.auth?.userId);
  if (!user) throw new ApiError(404, "User not found", "USER_NOT_FOUND");
  return sendSuccess(response, 200, "Current user", user);
}

export async function changePassword(request: Request, response: Response) {
  const { currentPassword, newPassword } = request.body;
  await authService.changePassword(request.auth!.userId, currentPassword, newPassword);
  return sendSuccess(response, 200, "Password changed successfully", {});
}
