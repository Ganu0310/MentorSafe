import { Schema, model } from "mongoose";

export const roles = ["USER", "RESPONDER", "SUPPORT_ADMIN", "SUPER_ADMIN"] as const;
export type Role = typeof roles[number];
export const userStatuses = ["ACTIVE", "SUSPENDED", "DELETED"] as const;

const userSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, unique: true, sparse: true, lowercase: true, trim: true, index: true },
  phone: { type: String, unique: true, sparse: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: roles, default: "USER", index: true },
  status: { type: String, enum: userStatuses, default: "ACTIVE", index: true },
  profile: {
    dateOfBirth: Date,
    gender: { type: String, trim: true, maxlength: 50 },
    bloodGroup: { type: String, trim: true, maxlength: 8 },
    medicalNotesEncrypted: { type: String, select: false },
    alternatePhone: { type: String, trim: true },
    defaultCity: { type: String, trim: true, maxlength: 100 },
    defaultArea: { type: String, trim: true, maxlength: 150 },
    avatarUrl: String
  },
  consent: {
    shareLocationDuringEmergency: { type: Boolean, default: true },
    notifyTrustedContacts: { type: Boolean, default: true },
    allowResponderContact: { type: Boolean, default: true }
  },
  twoFactor: {
    enabled: { type: Boolean, default: false },
    secretEncrypted: { type: String, select: false },
    recoveryCodesHash: [{ type: String, select: false }]
  },
  lastLoginAt: Date,
  deletedAt: Date
}, { timestamps: true, versionKey: false });

userSchema.set("toJSON", {
  transform: (_document, value) => {
    const output = value as Record<string, any>;
    delete output.passwordHash;
    delete output.__v;
    delete output.profile?.medicalNotesEncrypted;
    delete output.twoFactor?.secretEncrypted;
    delete output.twoFactor?.recoveryCodesHash;
    return value;
  }
});

export const User = model("User", userSchema);
