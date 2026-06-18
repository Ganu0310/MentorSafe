import { SafeWalk } from "./safe-walk.model";
import { User } from "../users/user.model";
import { EmergencyContact } from "../contacts/emergency-contact.model";
import { ApiError } from "../../utils/api-error";
import { emitToRoom } from "../../sockets/socket.service";
import { createSos } from "./alert.service";
import { createInAppNotification } from "../notifications/notification.service";
import { enqueueNotification } from "../../queues/notification.queue";

type Location = { latitude: number; longitude: number; accuracy?: number };

function point(lat: number, lng: number) {
  return { type: "Point" as const, coordinates: [lng, lat] };
}

export async function startSafeWalk(userId: string, input: {
  destinationName: string;
  latitude: number;
  longitude: number;
  etaMinutes: number;
  sharedContactIds: string[];
}) {
  const user = await User.findById(userId).select("fullName status profile.defaultCity").lean();
  if (!user || user.status !== "ACTIVE") throw new ApiError(403, "Account cannot initiate Safe Walk", "ACCOUNT_UNAVAILABLE");

  // Check if there is already an active Safe Walk for this user
  const existing = await SafeWalk.findOne({ userId, status: "ACTIVE" });
  if (existing) {
    throw new ApiError(409, "User already has an active Safe Walk", "SAFE_WALK_ALREADY_ACTIVE");
  }

  const estimatedArrivalTime = new Date(Date.now() + input.etaMinutes * 60 * 1000);
  const safeWalk = await SafeWalk.create({
    userId,
    destinationName: input.destinationName,
    destinationLocation: point(input.latitude, input.longitude),
    estimatedArrivalTime,
    status: "ACTIVE",
    sharedContactIds: input.sharedContactIds,
    routeTrail: []
  });

  // Create in-app notification
  await createInAppNotification({
    userId,
    title: "Safe Walk Journey Started",
    message: `Your journey tracking to ${input.destinationName} has started.`,
    type: "SAFE_WALK_STARTED"
  });

  // Notify Emergency Contacts
  if (input.sharedContactIds.length > 0) {
    const contacts = await EmergencyContact.find({ _id: { $in: input.sharedContactIds }, userId }).lean();
    const trackingUrl = `live-tracking/${safeWalk.id}`;
    const message = `${user.fullName} has started a Safe Walk journey to ${input.destinationName}. Follow live progress: ${trackingUrl}`;
    
    for (const contact of contacts) {
      for (const channel of contact.notificationChannels) {
        const payload = {
          userId,
          alertId: safeWalk.id, // using journey ID as placeholder
          contactId: contact._id.toString(),
          channel,
          recipient: channel === "EMAIL" ? contact.email! : contact.phone,
          recipientMasked: contact.phone, // mask phone
          message
        };
        await enqueueNotification(payload).catch(() => {});
      }
    }
  }

  const payload = {
    safeWalkId: safeWalk.id,
    destinationName: safeWalk.destinationName,
    estimatedArrivalTime: safeWalk.estimatedArrivalTime,
    status: safeWalk.status
  };
  emitToRoom(`user:${userId}`, "safe_walk:started", payload);

  return safeWalk;
}

export async function updateSafeWalkLocation(userId: string, location: Location) {
  const safeWalk = await SafeWalk.findOne({ userId, status: "ACTIVE" });
  if (!safeWalk) throw new ApiError(404, "No active Safe Walk found", "SAFE_WALK_NOT_ACTIVE");

  const capturedAt = new Date();
  safeWalk.routeTrail.push({
    location: point(location.latitude, location.longitude),
    accuracy: location.accuracy,
    capturedAt
  });
  await safeWalk.save();

  const payload = {
    safeWalkId: safeWalk.id,
    location: { latitude: location.latitude, longitude: location.longitude, accuracy: location.accuracy },
    capturedAt
  };
  emitToRoom(`user:${userId}`, "safe_walk:location_updated", payload);

  return safeWalk;
}

export async function completeSafeWalk(userId: string) {
  const safeWalk = await SafeWalk.findOne({ userId, status: "ACTIVE" });
  if (!safeWalk) throw new ApiError(404, "No active Safe Walk found", "SAFE_WALK_NOT_ACTIVE");

  safeWalk.status = "COMPLETED";
  await safeWalk.save();

  await createInAppNotification({
    userId,
    title: "Safe Walk Journey Completed",
    message: `You completed your journey to ${safeWalk.destinationName} safely.`,
    type: "SAFE_WALK_COMPLETED"
  });

  const payload = { safeWalkId: safeWalk.id, status: "COMPLETED" };
  emitToRoom(`user:${userId}`, "safe_walk:completed", payload);

  return safeWalk;
}

export async function cancelSafeWalk(userId: string) {
  const safeWalk = await SafeWalk.findOne({ userId, status: "ACTIVE" });
  if (!safeWalk) throw new ApiError(404, "No active Safe Walk found", "SAFE_WALK_NOT_ACTIVE");

  safeWalk.status = "CANCELLED";
  await safeWalk.save();

  const payload = { safeWalkId: safeWalk.id, status: "CANCELLED" };
  emitToRoom(`user:${userId}`, "safe_walk:cancelled", payload);

  return safeWalk;
}

export async function escalateSafeWalk(userId: string, currentCoords?: { latitude: number; longitude: number }) {
  const safeWalk = await SafeWalk.findOne({ userId, status: "ACTIVE" });
  if (!safeWalk) throw new ApiError(404, "No active Safe Walk found", "SAFE_WALK_NOT_ACTIVE");

  safeWalk.status = "ESCALATED";
  await safeWalk.save();

  const payload = { safeWalkId: safeWalk.id, status: "ESCALATED" };
  emitToRoom(`user:${userId}`, "safe_walk:escalated", payload);

  // Auto trigger SOS Alert!
  const lastTrail = safeWalk.routeTrail[safeWalk.routeTrail.length - 1];
  const triggerLocation = lastTrail ? {
    latitude: lastTrail.location.coordinates[1] ?? 0,
    longitude: lastTrail.location.coordinates[0] ?? 0,
    accuracy: lastTrail.accuracy ?? undefined,
    capturedAt: lastTrail.capturedAt.toISOString()
  } : {
    latitude: currentCoords?.latitude || 0,
    longitude: currentCoords?.longitude || 0,
    capturedAt: new Date().toISOString()
  };

  const alertResult = await createSos(userId, {
    triggerMode: "INSTANT",
    location: triggerLocation,
    addressText: `Safe Walk escalation to ${safeWalk.destinationName}`,
    severity: "HIGH"
  });

  return { safeWalk, alert: alertResult.alert };
}

export async function getActiveSafeWalk(userId: string) {
  return SafeWalk.findOne({ userId, status: "ACTIVE" }).lean();
}
