import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { env } from "../config/env";
import { ApiError } from "./api-error";

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function encryptSensitiveText(value: string): string {
  if (!env.ENCRYPTION_KEY) {
    throw new ApiError(503, "Sensitive-field encryption is not configured", "ENCRYPTION_NOT_CONFIGURED");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(env.ENCRYPTION_KEY, "hex"), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv, authTag, encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptSensitiveText(value: string): string {
  if (!env.ENCRYPTION_KEY) {
    throw new ApiError(503, "Sensitive-field encryption is not configured", "ENCRYPTION_NOT_CONFIGURED");
  }
  const [iv, authTag, encrypted] = value.split(".");
  if (!iv || !authTag || !encrypted) {
    throw new ApiError(500, "Encrypted value is invalid", "ENCRYPTED_VALUE_INVALID");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(env.ENCRYPTION_KEY, "hex"),
    Buffer.from(iv, "base64url")
  );
  decipher.setAuthTag(Buffer.from(authTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64url")),
    decipher.final()
  ]).toString("utf8");
}
