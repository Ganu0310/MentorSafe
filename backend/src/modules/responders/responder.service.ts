import { env } from "../../config/env";
import { ApiError } from "../../utils/api-error";
import { Alert } from "../alerts/alert.model";
import { ResponderProfile, type availabilityStatuses } from "./responder-profile.model";
import { VerificationDocument } from "./verification-document.model";
import { documentStorage } from "./storage.service";
import { emitToRoom } from "../../sockets/socket.service";

export async function getProfile(userId: string) {
  const profile = await ResponderProfile.findOne({ userId }).populate("userId", "fullName email phone").lean();
  if (!profile) throw new ApiError(404, "Responder profile not found", "RESPONDER_NOT_FOUND");
  return profile;
}

export async function updateProfile(userId: string, input: Record<string, unknown>) {
  const profile = await ResponderProfile.findOneAndUpdate({ userId }, { $set: input }, { new: true, runValidators: true });
  if (!profile) throw new ApiError(404, "Responder profile not found", "RESPONDER_NOT_FOUND");
  if (profile.verificationStatus === "VERIFIED") {
    profile.verificationStatus = "PENDING";
    profile.availabilityStatus = "OFFLINE";
    await profile.save();
  }
  return profile;
}

export async function updateLocation(userId: string, latitude: number, longitude: number) {
  const profile = await ResponderProfile.findOneAndUpdate(
    { userId },
    { currentLocation: { type: "Point", coordinates: [longitude, latitude] } },
    { new: true, runValidators: true }
  );
  if (!profile) throw new ApiError(404, "Responder profile not found", "RESPONDER_NOT_FOUND");
  return profile;
}

export async function setAvailability(userId: string, status: typeof availabilityStatuses[number]) {
  const profile = await ResponderProfile.findOne({ userId });
  if (!profile) throw new ApiError(404, "Responder profile not found", "RESPONDER_NOT_FOUND");
  if (status === "AVAILABLE" && profile.verificationStatus !== "VERIFIED") {
    throw new ApiError(403, "Only verified responders can become available", "RESPONDER_NOT_VERIFIED");
  }
  profile.availabilityStatus = status;
  await profile.save();
  emitToRoom("admin:city:global", "responder:availability_changed", {
    responderId: userId,
    availabilityStatus: status,
    updatedAt: new Date().toISOString()
  });
  return profile;
}

export async function nearbyAlerts(userId: string, radiusKm = env.RESPONDER_RADIUS_KM) {
  const profile = await ResponderProfile.findOne({ userId, verificationStatus: "VERIFIED" }).lean();
  if (!profile) throw new ApiError(403, "Verified responder required", "RESPONDER_NOT_VERIFIED");
  const [longitude, latitude] = profile.currentLocation?.coordinates ?? [];
  if (longitude === undefined || latitude === undefined) {
    throw new ApiError(400, "Current responder location is required", "LOCATION_REQUIRED");
  }
  if (longitude === 0 && latitude === 0) {
    throw new ApiError(400, "Current responder location is required", "LOCATION_REQUIRED");
  }
  return Alert.find({
    status: "ACTIVE",
    assignedResponderId: { $exists: false },
    declinedResponderIds: { $ne: userId },
    latestLocation: {
      $near: {
        $geometry: profile.currentLocation,
        $maxDistance: radiusKm * 1000
      }
    }
  })
    .select("severity triggerMode latestLocation latestLocationAt addressText createdAt")
    .limit(100)
    .lean();
}

export async function uploadVerificationDocument(
  userId: string,
  file: Express.Multer.File,
  documentType: string,
  expiresAt?: string
) {
  const stored = await documentStorage.upload(file, userId);
  return VerificationDocument.create({
    responderId: userId,
    documentType,
    storageKey: stored.key,
    storageProvider: stored.provider,
    originalFileName: file.originalname,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined
  });
}
