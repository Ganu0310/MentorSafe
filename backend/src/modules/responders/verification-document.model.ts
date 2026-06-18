import { Schema, model } from "mongoose";

const verificationDocumentSchema = new Schema({
  responderId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  documentType: { type: String, enum: ["GOVERNMENT_ID", "ORGANIZATION_ID", "TRAINING_CERTIFICATE", "ADDRESS_PROOF"], required: true },
  storageKey: { type: String, required: true, select: false },
  storageProvider: { type: String, required: true },
  originalFileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING", index: true },
  expiresAt: Date,
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date
}, { timestamps: true, versionKey: false });

verificationDocumentSchema.index({ responderId: 1, createdAt: -1 });

export const VerificationDocument = model("VerificationDocument", verificationDocumentSchema);
