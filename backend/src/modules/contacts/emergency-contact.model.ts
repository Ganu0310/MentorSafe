import { Schema, model } from "mongoose";

const emergencyContactSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  relation: { type: String, required: true, trim: true, maxlength: 80 },
  phone: { type: String, required: true, trim: true },
  email: { type: String, lowercase: true, trim: true },
  priority: { type: Number, default: 1, min: 1, max: 10 },
  isVerified: { type: Boolean, default: false },
  notificationChannels: [{ type: String, enum: ["SMS", "EMAIL", "WHATSAPP"] }]
}, { timestamps: true, versionKey: false });

emergencyContactSchema.index({ userId: 1, priority: 1 });
emergencyContactSchema.index({ userId: 1, phone: 1 }, { unique: true });

export const EmergencyContact = model("EmergencyContact", emergencyContactSchema);
