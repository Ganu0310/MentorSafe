import { Schema, model } from "mongoose";

const notificationLogSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  alertId: { type: Schema.Types.ObjectId, ref: "Alert", index: true },
  contactId: { type: Schema.Types.ObjectId, ref: "EmergencyContact" },
  channel: { type: String, enum: ["EMAIL", "SMS", "WHATSAPP", "SOCKET"], required: true },
  recipientMasked: { type: String, required: true },
  provider: { type: String, required: true },
  status: { type: String, enum: ["QUEUED", "SENT", "DELIVERED", "FAILED", "SKIPPED"], default: "QUEUED", index: true },
  providerMessageId: String,
  attempts: { type: Number, default: 0 },
  lastErrorCode: String,
  sentAt: Date,
  deliveredAt: Date
}, { timestamps: true, versionKey: false });

notificationLogSchema.index({ alertId: 1, createdAt: -1 });
notificationLogSchema.index({ status: 1, createdAt: 1 });

export const NotificationLog = model("NotificationLog", notificationLogSchema);
