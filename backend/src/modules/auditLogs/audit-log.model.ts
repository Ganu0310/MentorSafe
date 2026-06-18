import { Schema, model } from "mongoose";

const auditLogSchema = new Schema({
  actorId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  actorRole: String,
  action: { type: String, required: true, index: true },
  targetType: { type: String, required: true },
  targetId: { type: Schema.Types.ObjectId, index: true },
  result: { type: String, enum: ["SUCCESS", "DENIED", "FAILURE"], required: true },
  ip: String,
  userAgent: String,
  metadata: { type: Schema.Types.Mixed }
}, { timestamps: true, versionKey: false });

auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

export const AuditLog = model("AuditLog", auditLogSchema);
