import { Schema, model } from "mongoose";

export const verificationStatuses = ["PENDING", "VERIFIED", "REJECTED", "SUSPENDED"] as const;
export const responderTypes = ["VOLUNTEER", "NGO", "CAMPUS_SECURITY", "CORPORATE_SECURITY", "COMMUNITY_TEAM"] as const;
export const availabilityStatuses = ["AVAILABLE", "BUSY", "OFFLINE"] as const;

const responderProfileSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  verificationStatus: { type: String, enum: verificationStatuses, default: "PENDING", index: true },
  responderType: { type: String, enum: responderTypes, required: true },
  organizationName: { type: String, trim: true, maxlength: 160 },
  serviceCity: { type: String, trim: true, maxlength: 100, index: true },
  availabilityStatus: { type: String, enum: availabilityStatuses, default: "OFFLINE", index: true },
  currentLocation: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], default: [0, 0] }
  },
  codeOfConductAcceptedAt: Date,
  verificationReviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  verificationReviewedAt: Date,
  rejectionReason: String
}, { timestamps: true, versionKey: false });

responderProfileSchema.index({ currentLocation: "2dsphere" });
responderProfileSchema.index({ verificationStatus: 1, availabilityStatus: 1, serviceCity: 1 });

export const ResponderProfile = model("ResponderProfile", responderProfileSchema);
