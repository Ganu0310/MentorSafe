import type { RequestHandler } from "express";
import { verifyAccessToken } from "../modules/auth/token.service";
import { ApiError } from "../utils/api-error";
import { User, type Role } from "../modules/users/user.model";
import { asyncHandler } from "../utils/async-handler";
import { ResponderProfile } from "../modules/responders/responder-profile.model";

export const requireAuth: RequestHandler = asyncHandler(async (request, _response, next) => {
  const authorization = request.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required", "AUTH_REQUIRED");
  }
  const claims = verifyAccessToken(authorization.slice(7));
  const user = await User.findById(claims.sub).select("role status").lean();
  if (!user || user.status !== "ACTIVE") {
    throw new ApiError(401, "Account is unavailable", "ACCOUNT_UNAVAILABLE");
  }
  request.auth = { userId: claims.sub, role: user.role as Role, sessionId: claims.sessionId };
  next();
});

export function requireRole(...roles: Role[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.auth) {
      return next(new ApiError(401, "Authentication required", "AUTH_REQUIRED"));
    }
    if (!roles.includes(request.auth.role)) {
      return next(new ApiError(403, "You do not have permission for this action", "FORBIDDEN"));
    }
    next();
  };
}

export const requireVerifiedResponder: RequestHandler = asyncHandler(async (request, _response, next) => {
  if (!request.auth || request.auth.role !== "RESPONDER") {
    throw new ApiError(403, "Responder role required", "FORBIDDEN");
  }
  const profile = await ResponderProfile.findOne({ userId: request.auth.userId })
    .select("verificationStatus")
    .lean();
  if (profile?.verificationStatus !== "VERIFIED") {
    throw new ApiError(403, "Responder is not verified", "RESPONDER_NOT_VERIFIED");
  }
  next();
});
