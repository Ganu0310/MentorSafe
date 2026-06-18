import { User } from "./user.model";
import { ApiError } from "../../utils/api-error";
import { decryptSensitiveText, encryptSensitiveText } from "../../utils/crypto";

export async function getProfile(userId: string) {
  const user = await User.findById(userId).select("+profile.medicalNotesEncrypted");
  if (!user) throw new ApiError(404, "User not found", "USER_NOT_FOUND");
  const json = user.toObject();
  const encrypted = user.profile?.medicalNotesEncrypted;
  return {
    ...json,
    profile: {
      ...json.profile,
      medicalNotes: encrypted ? decryptSensitiveText(encrypted) : null,
      medicalNotesEncrypted: undefined
    }
  };
}

export async function updateProfile(userId: string, input: Record<string, unknown>) {
  const user = await User.findById(userId).select("+profile.medicalNotesEncrypted");
  if (!user) throw new ApiError(404, "User not found", "USER_NOT_FOUND");
  if (typeof input.fullName === "string") user.fullName = input.fullName;
  const profileFields = ["dateOfBirth", "gender", "bloodGroup", "alternatePhone", "defaultCity", "defaultArea", "avatarUrl"] as const;
  for (const field of profileFields) {
    if (field in input) {
      const value = input[field];
      user.set(`profile.${field}`, field === "dateOfBirth" && typeof value === "string" ? new Date(value) : value);
    }
  }
  if ("medicalNotes" in input) {
    const notes = input.medicalNotes;
    user.set("profile.medicalNotesEncrypted", typeof notes === "string" && notes ? encryptSensitiveText(notes) : undefined);
  }
  if (input.consent && typeof input.consent === "object") {
    for (const [key, value] of Object.entries(input.consent)) {
      user.set(`consent.${key}`, value);
    }
  }
  await user.save();
  return getProfile(userId);
}
