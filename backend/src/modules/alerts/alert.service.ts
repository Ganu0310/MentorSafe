import { Alert, activeAlertStatuses, type AlertStatus } from "./alert.model";
import { AlertLocationUpdate } from "./alert-location-update.model";
import { ResponderProfile } from "../responders/responder-profile.model";
import { EmergencyContact } from "../contacts/emergency-contact.model";
import { User, type Role } from "../users/user.model";
import { env } from "../../config/env";
import { ApiError } from "../../utils/api-error";
import { enqueueNotification } from "../../queues/notification.queue";
import { emitToRoom } from "../../sockets/socket.service";
import { assertAlertTransition } from "./alert-state";
import { pagination } from "../../utils/pagination";
import { createInAppNotification } from "../notifications/notification.service";

type Location = { latitude: number; longitude: number; accuracy?: number; capturedAt: string };
type Auth = { userId: string; role: Role };

function point(location: Location) {
  return { type: "Point" as const, coordinates: [location.longitude, location.latitude] };
}

function maskRecipient(value: string): string {
  if (value.includes("@")) {
    const [name, domain] = value.split("@");
    return `${name?.slice(0, 2)}***@${domain}`;
  }
  return `${value.slice(0, 3)}***${value.slice(-2)}`;
}

export async function createSos(userId: string, input: {
  triggerMode: string;
  location: Location;
  addressText?: string;
  severity: string;
}) {
  const user = await User.findById(userId).select("fullName status consent profile.defaultCity").lean();
  if (!user || user.status !== "ACTIVE") throw new ApiError(403, "Account cannot create alerts", "ACCOUNT_UNAVAILABLE");
  if (!user.consent?.shareLocationDuringEmergency) {
    throw new ApiError(403, "Location-sharing consent is required for SOS", "LOCATION_CONSENT_REQUIRED");
  }
  const capturedAt = new Date(input.location.capturedAt);
  const alert = await Alert.create({
    userId,
    status: "ACTIVE",
    triggerMode: input.triggerMode,
    severity: input.severity,
    initialLocation: point(input.location),
    latestLocation: point(input.location),
    latestLocationAt: capturedAt,
    addressText: input.addressText
  });
  await createInAppNotification({
    userId,
    title: "SOS Alert Activated",
    message: `Your SOS alert has been triggered. Active tracking is enabled.`,
    type: "ALERT_TRIGGERED",
    alertId: alert._id.toString()
  });
  await AlertLocationUpdate.create({
    alertId: alert._id,
    userId,
    location: point(input.location),
    accuracy: input.location.accuracy,
    capturedAt,
    purgeAt: new Date(Date.now() + env.LOCATION_RETENTION_DAYS * 86_400_000)
  });

  const responders = await ResponderProfile.find({
    verificationStatus: "VERIFIED",
    availabilityStatus: "AVAILABLE",
    currentLocation: {
      $near: {
        $geometry: point(input.location),
        $maxDistance: env.RESPONDER_RADIUS_KM * 1000
      }
    }
  }).select("userId").limit(100).lean();

  const eventPayload = {
    alertId: alert.id,
    severity: alert.severity,
    createdAt: alert.createdAt,
    location: { latitude: input.location.latitude, longitude: input.location.longitude }
  };
  for (const responder of responders) {
    emitToRoom(`responder:${responder.userId.toString()}`, "alert:created", eventPayload);
  }
  emitToRoom(`user:${userId}`, "alert:created", eventPayload);
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_CREATED", alertId: alert.id });
  if (user.profile?.defaultCity) {
    emitToRoom(`admin:city:${user.profile.defaultCity}`, "admin:dashboard_updated", { reason: "ALERT_CREATED", alertId: alert.id });
  }

  let trustedContactsQueued = 0;
  if (user.consent?.notifyTrustedContacts) {
    const contacts = await EmergencyContact.find({ userId }).lean();
    const locationText = input.addressText ??
      `${input.location.latitude.toFixed(6)}, ${input.location.longitude.toFixed(6)}`;
    const message = `${user.fullName} triggered a MentorSafe emergency alert at ${locationText}. This service does not replace official emergency services.`;
    for (const contact of contacts) {
      for (const channel of contact.notificationChannels) {
        if (channel === "EMAIL" && contact.email) {
          if (await enqueueNotification({
            userId,
            alertId: alert.id,
            contactId: contact._id.toString(),
            channel: "EMAIL",
            recipient: contact.email,
            recipientMasked: maskRecipient(contact.email),
            subject: "MentorSafe emergency alert",
            message
          })) trustedContactsQueued += 1;
        }
        if (channel === "SMS") {
          if (await enqueueNotification({
            userId,
            alertId: alert.id,
            contactId: contact._id.toString(),
            channel: "SMS",
            recipient: contact.phone,
            recipientMasked: maskRecipient(contact.phone),
            message
          })) trustedContactsQueued += 1;
        }
        if (channel === "WHATSAPP") {
          if (await enqueueNotification({
            userId,
            alertId: alert.id,
            contactId: contact._id.toString(),
            channel: "WHATSAPP",
            recipient: contact.phone,
            recipientMasked: maskRecipient(contact.phone),
            message
          })) trustedContactsQueued += 1;
        }
      }
    }
  }
  return {
    alert,
    nearbyRespondersNotified: responders.length,
    trustedContactsQueued
  };
}

export async function getActive(auth: Auth) {
  if (auth.role === "USER") {
    return Alert.findOne({ userId: auth.userId, status: { $in: activeAlertStatuses } })
      .populate("assignedResponderId", "fullName phone")
      .lean();
  }
  if (auth.role === "RESPONDER") {
    return Alert.findOne({ assignedResponderId: auth.userId, status: { $in: activeAlertStatuses } })
      .populate("userId", "fullName")
      .lean();
  }
  return Alert.find({ status: { $in: activeAlertStatuses } })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("userId", "fullName profile.defaultCity")
    .populate("assignedResponderId", "fullName")
    .lean();
}

export async function updateLocation(userId: string, alertId: string, location: Location) {
  const alert = await Alert.findOne({ _id: alertId, userId, status: { $in: activeAlertStatuses } });
  if (!alert) throw new ApiError(409, "Alert is not active or not owned by this user", "ALERT_NOT_ACTIVE");
  const capturedAt = new Date(location.capturedAt);
  alert.latestLocation = point(location);
  alert.latestLocationAt = capturedAt;
  await alert.save();
  await AlertLocationUpdate.create({
    alertId,
    userId,
    location: point(location),
    accuracy: location.accuracy,
    capturedAt,
    purgeAt: new Date(Date.now() + env.LOCATION_RETENTION_DAYS * 86_400_000)
  });
  const payload = {
    alertId,
    location: { latitude: location.latitude, longitude: location.longitude, accuracy: location.accuracy },
    capturedAt
  };
  emitToRoom(`alert:${alertId}`, "alert:location_updated", payload);
  if (alert.assignedResponderId) {
    emitToRoom(`responder:${alert.assignedResponderId.toString()}`, "alert:location_updated", payload);
  }
  return alert;
}

export async function cancelAlert(userId: string, alertId: string, reason: string) {
  const alert = await Alert.findOne({ _id: alertId, userId, status: { $in: activeAlertStatuses } });
  if (!alert) throw new ApiError(409, "Alert is not active or not owned by this user", "ALERT_NOT_ACTIVE");
  assertAlertTransition(alert.status as AlertStatus, "CANCELLED");
  alert.status = "CANCELLED";
  alert.cancellationReason = reason;
  alert.closedAt = new Date();
  alert.closedBy = userId as never;
  await alert.save();
  await createInAppNotification({
    userId,
    title: "SOS Alert Cancelled",
    message: `Your SOS alert was cancelled. Reason: ${reason}`,
    type: "ALERT_CLOSED",
    alertId: alert._id.toString()
  });
  if (alert.assignedResponderId) {
    await createInAppNotification({
      userId: alert.assignedResponderId.toString(),
      title: "SOS Alert Cancelled",
      message: `The SOS alert you were assigned to has been cancelled by the user.`,
      type: "ALERT_CLOSED",
      alertId: alert._id.toString()
    });
  }
  emitToRoom(`alert:${alertId}`, "alert:closed", { alertId, status: "CANCELLED", updatedAt: alert.closedAt });
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_CANCELLED", alertId });
  return alert;
}

export async function acceptAlert(responderId: string, alertId: string) {
  const profile = await ResponderProfile.findOne({
    userId: responderId,
    verificationStatus: "VERIFIED",
    availabilityStatus: "AVAILABLE"
  });
  if (!profile) throw new ApiError(403, "Verified available responder required", "RESPONDER_NOT_AVAILABLE");
  const existing = await Alert.exists({
    assignedResponderId: responderId,
    status: { $in: activeAlertStatuses }
  });
  if (existing) throw new ApiError(409, "Responder already has an active assignment", "RESPONDER_ALREADY_ASSIGNED");
  const alert = await Alert.findOneAndUpdate(
    { _id: alertId, status: "ACTIVE", assignedResponderId: { $exists: false }, declinedResponderIds: { $ne: responderId } },
    { status: "RESPONDER_ASSIGNED", assignedResponderId: responderId, acceptedAt: new Date() },
    { new: true }
  );
  if (!alert) throw new ApiError(409, "Alert is no longer available", "ALERT_NOT_ACTIVE");
  profile.availabilityStatus = "BUSY";
  await profile.save();
  const responderUser = await User.findById(responderId).select("fullName").lean();
  const responderName = responderUser?.fullName || "A responder";
  await createInAppNotification({
    userId: alert.userId.toString(),
    title: "Responder Assigned",
    message: `${responderName} has accepted your alert and is on the way.`,
    type: "ALERT_ASSIGNED",
    alertId: alert._id.toString()
  });
  await createInAppNotification({
    userId: responderId,
    title: "SOS Alert Accepted",
    message: `You have accepted SOS Alert. Please navigate to the victim's location.`,
    type: "ALERT_ASSIGNED",
    alertId: alert._id.toString()
  });
  const payload = { alertId, responderId, status: alert.status, acceptedAt: alert.acceptedAt };
  emitToRoom(`user:${alert.userId.toString()}`, "alert:assigned", payload);
  emitToRoom(`alert:${alertId}`, "alert:assigned", payload);
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_ASSIGNED", alertId });
  return alert;
}

export async function declineAlert(responderId: string, alertId: string) {
  const result = await Alert.updateOne(
    { _id: alertId, status: "ACTIVE" },
    { $addToSet: { declinedResponderIds: responderId } }
  );
  if (!result.matchedCount) throw new ApiError(409, "Alert is no longer available", "ALERT_NOT_ACTIVE");
}

export async function updateStatus(auth: Auth, alertId: string, status: AlertStatus, note?: string) {
  const filter = auth.role === "RESPONDER"
    ? { _id: alertId, assignedResponderId: auth.userId, status: { $in: activeAlertStatuses } }
    : { _id: alertId, status: { $in: activeAlertStatuses } };
  const alert = await Alert.findOne(filter);
  if (!alert) throw new ApiError(404, "Active alert not found in your scope", "ALERT_NOT_FOUND");
  if (["CLOSED", "CANCELLED"].includes(status)) {
    throw new ApiError(400, "Use the close or cancel endpoint", "INVALID_ALERT_ACTION");
  }
  if (status === "RESPONDER_ASSIGNED" && !alert.assignedResponderId) {
    throw new ApiError(400, "Use responder acceptance or an assignment workflow", "RESPONDER_ASSIGNMENT_REQUIRED");
  }
  assertAlertTransition(alert.status as AlertStatus, status);
  alert.status = status;
  if (status === "ESCALATED" && note) alert.escalationNotes = note;
  await alert.save();
  await createInAppNotification({
    userId: alert.userId.toString(),
    title: "SOS Status Updated",
    message: `Your SOS alert status was updated to ${status}.`,
    type: "STATUS_UPDATED",
    alertId: alert._id.toString()
  });
  if (alert.assignedResponderId) {
    await createInAppNotification({
      userId: alert.assignedResponderId.toString(),
      title: "SOS Status Updated",
      message: `The SOS alert status was updated to ${status}.`,
      type: "STATUS_UPDATED",
      alertId: alert._id.toString()
    });
  }
  const payload = { alertId, status, updatedBy: auth.role, updatedAt: alert.updatedAt };
  emitToRoom(`user:${alert.userId.toString()}`, "alert:status_updated", payload);
  emitToRoom(`alert:${alertId}`, "alert:status_updated", payload);
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_STATUS_UPDATED", alertId });
  return alert;
}

export async function closeAlert(auth: Auth, alertId: string, reason: string) {
  const ownership = auth.role === "USER"
    ? { userId: auth.userId }
    : auth.role === "RESPONDER"
      ? { assignedResponderId: auth.userId }
      : {};
  const alert = await Alert.findOne({ _id: alertId, ...ownership, status: { $in: activeAlertStatuses } });
  if (!alert) throw new ApiError(404, "Active alert not found in your scope", "ALERT_NOT_FOUND");
  assertAlertTransition(alert.status as AlertStatus, "CLOSED");
  alert.status = "CLOSED";
  alert.closureReason = reason;
  alert.closedAt = new Date();
  alert.closedBy = auth.userId as never;
  await alert.save();
  if (alert.assignedResponderId) {
    await ResponderProfile.updateOne({ userId: alert.assignedResponderId }, { availabilityStatus: "AVAILABLE" });
  }
  await createInAppNotification({
    userId: alert.userId.toString(),
    title: "SOS Alert Closed",
    message: `Your SOS alert has been closed. Reason: ${reason}`,
    type: "ALERT_CLOSED",
    alertId: alert._id.toString()
  });
  if (alert.assignedResponderId) {
    await createInAppNotification({
      userId: alert.assignedResponderId.toString(),
      title: "SOS Alert Closed",
      message: `The SOS alert you were assigned to has been closed. Reason: ${reason}`,
      type: "ALERT_CLOSED",
      alertId: alert._id.toString()
    });
  }
  const payload = { alertId, status: "CLOSED", closedAt: alert.closedAt };
  emitToRoom(`user:${alert.userId.toString()}`, "alert:closed", payload);
  emitToRoom(`alert:${alertId}`, "alert:closed", payload);
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_CLOSED", alertId });
  return alert;
}

export async function history(auth: Auth, query: { page: number; limit: number; status?: AlertStatus }) {
  const filter: Record<string, unknown> = auth.role === "USER"
    ? { userId: auth.userId }
    : auth.role === "RESPONDER"
      ? { assignedResponderId: auth.userId }
      : {};
  if (query.status) filter.status = query.status;
  const { skip, limit } = pagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    Alert.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("userId", "fullName phone")
      .populate("assignedResponderId", "fullName phone")
      .lean(),
    Alert.countDocuments(filter)
  ]);
  return { items, page: query.page, limit, total, pages: Math.ceil(total / limit) };
}
