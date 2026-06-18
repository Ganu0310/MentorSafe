import { randomUUID } from "node:crypto";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { env } from "../../config/env";
import type { Role } from "../users/user.model";
import { ApiError } from "../../utils/api-error";

export type AccessClaims = JwtPayload & {
  sub: string;
  role: Role;
  sessionId: string;
  type: "access";
};

export type RefreshClaims = JwtPayload & {
  sub: string;
  role: Role;
  jti: string;
  type: "refresh";
};

export function createTokenPair(userId: string, role: Role, sessionId = randomUUID()) {
  const accessToken = jwt.sign(
    { role, sessionId, type: "access" },
    env.JWT_ACCESS_SECRET,
    { subject: userId, expiresIn: env.ACCESS_TOKEN_EXPIRES_IN } as SignOptions
  );
  const jti = randomUUID();
  const refreshToken = jwt.sign(
    { role, type: "refresh" },
    env.JWT_REFRESH_SECRET,
    { subject: userId, jwtid: jti, expiresIn: env.REFRESH_TOKEN_EXPIRES_IN } as SignOptions
  );
  const decoded = jwt.decode(refreshToken) as JwtPayload | null;
  if (!decoded?.exp) {
    throw new ApiError(500, "Could not create refresh token", "TOKEN_CREATION_FAILED");
  }
  return {
    accessToken,
    refreshToken,
    sessionId,
    jti,
    refreshExpiresAt: new Date(decoded.exp * 1000)
  };
}

export function verifyAccessToken(token: string): AccessClaims {
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessClaims;
    if (claims.type !== "access" || !claims.sub || !claims.role || !claims.sessionId) {
      throw new Error("Invalid access claims");
    }
    return claims;
  } catch {
    throw new ApiError(401, "Authentication required", "AUTH_REQUIRED");
  }
}

export function verifyRefreshToken(token: string): RefreshClaims {
  try {
    const claims = jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshClaims;
    if (claims.type !== "refresh" || !claims.sub || !claims.role || !claims.jti) {
      throw new Error("Invalid refresh claims");
    }
    return claims;
  } catch {
    throw new ApiError(401, "Refresh token is invalid or expired", "REFRESH_TOKEN_INVALID");
  }
}
