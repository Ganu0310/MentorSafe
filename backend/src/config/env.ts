import "dotenv/config";
import { z } from "zod";

const durationPattern = /^\d+(ms|s|m|h|d)$/;
const optionalUrl = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.url().optional()
);
const developmentAccessSecret = "development-access-secret-change-me";
const developmentRefreshSecret = "development-refresh-secret-change-me";
const developmentMongoUri = "mongodb://127.0.0.1:27017/mentorsafe";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URLS: z.string().default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1).default(developmentMongoUri),
  JWT_ACCESS_SECRET: z.string().min(32).default(developmentAccessSecret),
  JWT_REFRESH_SECRET: z.string().min(32).default(developmentRefreshSecret),
  ACCESS_TOKEN_EXPIRES_IN: z.string().regex(durationPattern).default("15m"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().regex(durationPattern).default("7d"),
  REFRESH_COOKIE_NAME: z.string().default("mentorsafe_refresh"),
  REDIS_URL: z.string().optional().default(""),
  RESPONDER_RADIUS_KM: z.coerce.number().positive().max(100).default(10),
  LOCATION_RETENTION_DAYS: z.coerce.number().int().positive().default(60),
  ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/).optional(),
  EMAIL_PROVIDER: z.enum(["disabled", "resend"]).default("disabled"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  SMS_PROVIDER: z.enum(["disabled", "twilio"]).default("disabled"),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_FROM: z.string().optional(),
  TWILIO_WHATSAPP_FROM: z.string().optional(),
  STORAGE_PROVIDER: z.enum(["disabled", "s3"]).default("disabled"),
  S3_ENDPOINT: optionalUrl,
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  LOG_LEVEL: z.string().default("info"),
  SEED_VERIFIED_BY: z.string().optional(),
  INITIAL_ADMIN_NAME: z.string().optional(),
  INITIAL_ADMIN_EMAIL: z.string().optional(),
  INITIAL_ADMIN_PASSWORD: z.string().optional()
}).superRefine((value, context) => {
  if (value.NODE_ENV === "production") {
    if (!value.REDIS_URL) {
      context.addIssue({ code: "custom", path: ["REDIS_URL"], message: "Redis is required in production" });
    }
    if (!value.ENCRYPTION_KEY) {
      context.addIssue({ code: "custom", path: ["ENCRYPTION_KEY"], message: "Encryption key is required in production" });
    }
    if (value.JWT_ACCESS_SECRET === developmentAccessSecret || value.JWT_REFRESH_SECRET === developmentRefreshSecret) {
      context.addIssue({ code: "custom", path: ["JWT_ACCESS_SECRET"], message: "Production JWT secrets must be explicitly configured" });
    }
    if (value.MONGODB_URI === developmentMongoUri) {
      context.addIssue({ code: "custom", path: ["MONGODB_URI"], message: "Production MongoDB URI must be explicitly configured" });
    }
  }
  if (value.EMAIL_PROVIDER === "resend" && (!value.RESEND_API_KEY || !value.EMAIL_FROM)) {
    context.addIssue({ code: "custom", path: ["EMAIL_PROVIDER"], message: "Resend credentials are incomplete" });
  }
  if (value.SMS_PROVIDER === "twilio" && (!value.TWILIO_ACCOUNT_SID || !value.TWILIO_AUTH_TOKEN || !value.TWILIO_FROM)) {
    context.addIssue({ code: "custom", path: ["SMS_PROVIDER"], message: "Twilio credentials are incomplete" });
  }
  if (value.STORAGE_PROVIDER === "s3" && (
    !value.S3_ENDPOINT || !value.S3_BUCKET || !value.S3_ACCESS_KEY_ID || !value.S3_SECRET_ACCESS_KEY
  )) {
    context.addIssue({ code: "custom", path: ["STORAGE_PROVIDER"], message: "S3 credentials are incomplete" });
  }
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${z.prettifyError(parsed.error)}`);
}

export const env = {
  ...parsed.data,
  clientUrls: parsed.data.CLIENT_URLS.split(",").map((url) => url.trim()).filter(Boolean)
};
