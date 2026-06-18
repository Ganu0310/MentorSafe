import { Schema, model } from "mongoose";

export const resourceTypes = ["POLICE_STATION", "HOSPITAL", "NGO", "ONE_STOP_CENTER", "HELPLINE", "CAMPUS_SECURITY", "SAFE_ZONE"] as const;
export const resourceVerificationStatuses = ["UNVERIFIED", "VERIFIED", "NEEDS_REVIEW"] as const;

const safetyResourceSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  resourceType: { type: String, enum: resourceTypes, required: true, index: true },
  phone: String,
  email: { type: String, lowercase: true, trim: true },
  address: String,
  city: { type: String, trim: true, index: true },
  state: { type: String, trim: true },
  location: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }
  },
  sourceUrl: { type: String, required: true },
  sourcePublisher: { type: String, required: true },
  sourceTitle: String,
  sourceType: { type: String, enum: ["official", "government_dataset", "open_map", "verified_partner", "media_api"], required: true },
  licenseOrTerms: String,
  verificationStatus: { type: String, enum: resourceVerificationStatuses, default: "NEEDS_REVIEW", index: true },
  lastVerifiedAt: Date,
  verifiedBy: { type: Schema.Types.ObjectId, ref: "User" },
  imageUrl: String,
  imageSourceUrl: String,
  imageLicense: String,
  imageAttribution: String,
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true, versionKey: false });

safetyResourceSchema.index({ location: "2dsphere" });
safetyResourceSchema.index({ sourceUrl: 1, name: 1, city: 1 }, { unique: true });
safetyResourceSchema.index({ city: 1, verificationStatus: 1, isActive: 1 });

export const SafetyResource = model("SafetyResource", safetyResourceSchema);
