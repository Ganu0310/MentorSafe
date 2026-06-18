import bcrypt from "bcryptjs";
import { User, type Role } from "../users/user.model";
import { ResponderProfile } from "../responders/responder-profile.model";
import { RefreshSession } from "./refresh-session.model";
import { ApiError } from "../../utils/api-error";
import { sha256 } from "../../utils/crypto";
import { createTokenPair, verifyRefreshToken } from "./token.service";
import { writeAuditLog } from "../auditLogs/audit.service";

type ClientContext = { ip?: string; userAgent?: string };
type RegisterInput = {
  fullName: string;
  email?: string;
  phone?: string;
  password: string;
  role: "USER" | "RESPONDER";
  responderType?: string;
  organizationName?: string;
  serviceCity?: string;
  codeOfConductAccepted?: boolean;
};

async function persistSession(
  userId: string,
  jti: string,
  refreshToken: string,
  expiresAt: Date,
  context: ClientContext
) {
  await RefreshSession.create({
    userId,
    jti,
    tokenHash: sha256(refreshToken),
    expiresAt,
    ip: context.ip,
    userAgent: context.userAgent
  });
}

export async function register(input: RegisterInput, context: ClientContext) {
  const duplicate = await User.exists({
    $or: [
      ...(input.email ? [{ email: input.email.toLowerCase() }] : []),
      ...(input.phone ? [{ phone: input.phone }] : [])
    ]
  });
  if (duplicate) {
    throw new ApiError(409, "An account with that email or phone already exists", "ACCOUNT_EXISTS");
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    passwordHash,
    role: input.role
  });
  if (input.role === "RESPONDER") {
    await ResponderProfile.create({
      userId: user._id,
      responderType: input.responderType,
      organizationName: input.organizationName,
      serviceCity: input.serviceCity,
      codeOfConductAcceptedAt: input.codeOfConductAccepted ? new Date() : undefined
    });
  }
  const tokens = createTokenPair(user.id, user.role as Role);
  await persistSession(user.id, tokens.jti, tokens.refreshToken, tokens.refreshExpiresAt, context);
  await writeAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "AUTH_REGISTER",
    targetType: "User",
    targetId: user.id
  });
  return { user, ...tokens };
}

export async function login(identifier: string, password: string, context: ClientContext) {
  const normalized = identifier.includes("@") ? identifier.toLowerCase() : identifier;
  const user = await User.findOne({
    $or: [{ email: normalized }, { phone: normalized }]
  }).select("+passwordHash");
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) {
    await writeAuditLog({
      action: "AUTH_LOGIN",
      targetType: "User",
      result: "DENIED",
      metadata: { identifierHash: sha256(normalized) }
    });
    throw new ApiError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  }
  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Account is suspended or deleted", "ACCOUNT_UNAVAILABLE");
  }
  user.lastLoginAt = new Date();
  await user.save();
  const tokens = createTokenPair(user.id, user.role as Role);
  await persistSession(user.id, tokens.jti, tokens.refreshToken, tokens.refreshExpiresAt, context);
  await writeAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "AUTH_LOGIN",
    targetType: "User",
    targetId: user.id
  });
  return { user, ...tokens };
}

export async function rotateRefreshToken(rawToken: string, context: ClientContext) {
  const claims = verifyRefreshToken(rawToken);
  const session = await RefreshSession.findOne({ jti: claims.jti }).select("+tokenHash");
  if (!session || session.revokedAt || session.tokenHash !== sha256(rawToken)) {
    if (session?.userId) {
      await RefreshSession.updateMany({ userId: session.userId, revokedAt: null }, { revokedAt: new Date() });
    }
    throw new ApiError(401, "Refresh token reuse or invalid session detected", "REFRESH_TOKEN_REJECTED");
  }
  const user = await User.findById(claims.sub);
  if (!user || user.status !== "ACTIVE") {
    throw new ApiError(401, "Account is unavailable", "ACCOUNT_UNAVAILABLE");
  }
  const tokens = createTokenPair(user.id, user.role as Role);
  session.revokedAt = new Date();
  session.replacedByJti = tokens.jti;
  await session.save();
  await persistSession(user.id, tokens.jti, tokens.refreshToken, tokens.refreshExpiresAt, context);
  return { user, ...tokens };
}

export async function logout(rawToken?: string): Promise<void> {
  if (!rawToken) return;
  try {
    const claims = verifyRefreshToken(rawToken);
    await RefreshSession.updateOne({ jti: claims.jti }, { revokedAt: new Date() });
  } catch {
    // Logout remains idempotent even for expired or malformed cookies.
  }
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new ApiError(404, "User not found", "USER_NOT_FOUND");
  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) throw new ApiError(400, "Incorrect current password", "INCORRECT_CURRENT_PASSWORD");

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  await writeAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "USER_PASSWORD_CHANGED",
    targetType: "User",
    targetId: user.id
  });
}
