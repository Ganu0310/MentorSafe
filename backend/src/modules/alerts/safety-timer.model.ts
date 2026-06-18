import { Schema, model } from "mongoose";

const safetyTimerSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  durationMs: { type: Number, required: true },
  expiresAt: { type: Date, required: true, index: true },
  status: {
    type: String,
    enum: ["ACTIVE", "WARNING", "EXPIRED", "CANCELLED", "COMPLETED"],
    default: "ACTIVE",
    index: true
  },
  hashedPin: { type: String, required: true },
  bullJobId: { type: String, index: true }
}, { timestamps: true, versionKey: false });

export const SafetyTimer = model("SafetyTimer", safetyTimerSchema);
