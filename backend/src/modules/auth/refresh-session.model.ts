import { Schema, model } from "mongoose";

const refreshSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  jti: { type: String, required: true, unique: true },
  tokenHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true, expires: 0 },
  revokedAt: Date,
  replacedByJti: String,
  ip: String,
  userAgent: String
}, { timestamps: true, versionKey: false });

refreshSessionSchema.index({ userId: 1, createdAt: -1 });

export const RefreshSession = model("RefreshSession", refreshSessionSchema);
