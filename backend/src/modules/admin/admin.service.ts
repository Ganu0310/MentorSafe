import { startOfDay } from "../../utils/time";
import { pagination } from "../../utils/pagination";
import { ApiError } from "../../utils/api-error";
import { Alert, activeAlertStatuses } from "../alerts/alert.model";
import { AuditLog } from "../auditLogs/audit-log.model";
import { NotificationLog } from "../notifications/notification-log.model";
import { generateReport } from "../reports/report.service";
import { ResponderProfile } from "../responders/responder-profile.model";
import { VerificationDocument } from "../responders/verification-document.model";
import { SafetyResource } from "../safetyResources/safety-resource.model";
import { User } from "../users/user.model";

export async function dashboard() {
  const today = startOfDay(new Date());
  const [
    activeAlerts,
    alertsToday,
    verifiedResponders,
    pendingResponders,
    resourcesNeedingReview,
    notificationFailures,
    responseMetric
  ] = await Promise.all([
    Alert.countDocuments({ status: { $in: activeAlertStatuses } }),
    Alert.countDocuments({ createdAt: { $gte: today } }),
    ResponderProfile.countDocuments({ verificationStatus: "VERIFIED" }),
    ResponderProfile.countDocuments({ verificationStatus: "PENDING" }),
    SafetyResource.countDocuments({ verificationStatus: "NEEDS_REVIEW", isActive: true }),
    NotificationLog.countDocuments({ status: "FAILED", createdAt: { $gte: today } }),
    Alert.aggregate([
      { $match: { acceptedAt: { $exists: true } } },
      { $group: { _id: null, averageMs: { $avg: { $subtract: ["$acceptedAt", "$createdAt"] } } } }
    ])
  ]);
  return {
    activeAlerts,
    alertsToday,
    averageResponseTimeMs: responseMetric[0]?.averageMs ?? null,
    verifiedResponders,
    pendingResponders,
    resourcesNeedingReview,
    notificationFailures
  };
}

export async function listAlerts(query: { page: number; limit: number; status?: string }) {
  const filter = query.status ? { status: query.status } : {};
  const { skip, limit } = pagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    Alert.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("userId", "fullName profile.defaultCity")
      .populate("assignedResponderId", "fullName")
      .lean(),
    Alert.countDocuments(filter)
  ]);
  return { items, page: query.page, limit, total, pages: Math.ceil(total / limit) };
}

export async function pendingResponders() {
  const profiles = await ResponderProfile.find({ verificationStatus: "PENDING" })
    .sort({ createdAt: 1 })
    .populate("userId", "fullName email phone")
    .lean();
  const responderIds = profiles.map(p => p.userId?._id || p.userId);
  const documents = await VerificationDocument.find({
    responderId: { $in: responderIds }
  }).lean();
  return profiles.map(profile => ({
    ...profile,
    documents: documents.filter(d => d.responderId.toString() === (profile.userId?._id || profile.userId).toString())
  }));
}

export function verifiedResponders() {
  return ResponderProfile.find({ verificationStatus: "VERIFIED" })
    .populate("userId", "fullName email phone")
    .lean();
}

export async function verifyResponder(
  profileId: string,
  adminId: string,
  decision: "VERIFIED" | "REJECTED" | "SUSPENDED",
  reason?: string
) {
  const profile = await ResponderProfile.findById(profileId);
  if (!profile) throw new ApiError(404, "Responder profile not found", "RESPONDER_NOT_FOUND");
  profile.verificationStatus = decision;
  profile.verificationReviewedBy = adminId as never;
  profile.verificationReviewedAt = new Date();
  profile.rejectionReason = decision === "VERIFIED" ? undefined : reason;
  profile.availabilityStatus = "OFFLINE";
  await profile.save();

  const { createInAppNotification } = await import("../notifications/notification.service");
  if (decision === "VERIFIED") {
    await createInAppNotification({
      userId: profile.userId.toString(),
      title: "Responder Profile Approved",
      message: "Your responder profile has been approved. You can now set your availability and receive emergency alerts.",
      type: "TEST_ALERT"
    });
  } else if (decision === "REJECTED") {
    await createInAppNotification({
      userId: profile.userId.toString(),
      title: "Responder Profile Rejected",
      message: `Your responder profile was rejected. Reason: ${reason || "No reason provided."}`,
      type: "TEST_ALERT"
    });
  } else if (decision === "SUSPENDED") {
    await createInAppNotification({
      userId: profile.userId.toString(),
      title: "Responder Profile Suspended",
      message: `Your responder profile was suspended. Reason: ${reason || "No reason provided."}`,
      type: "TEST_ALERT"
    });
  }

  return profile;
}

export async function listUsers(query: { page: number; limit: number; status?: string }) {
  const filter = query.status ? { status: query.status } : {};
  const { skip, limit } = pagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .select("fullName email phone role status profile.defaultCity createdAt lastLoginAt")
      .lean(),
    User.countDocuments(filter)
  ]);
  return { items, page: query.page, limit, total, pages: Math.ceil(total / limit) };
}

export async function updateUserStatus(
  userId: string,
  status: "ACTIVE" | "SUSPENDED",
  actorId: string,
  actorRole: "SUPPORT_ADMIN" | "SUPER_ADMIN"
) {
  if (userId === actorId && status === "SUSPENDED") {
    throw new ApiError(400, "Administrators cannot suspend their own account", "SELF_SUSPEND_FORBIDDEN");
  }
  const target = await User.findById(userId);
  if (!target) throw new ApiError(404, "User not found", "USER_NOT_FOUND");
  if (actorRole === "SUPPORT_ADMIN" && ["SUPPORT_ADMIN", "SUPER_ADMIN"].includes(target.role)) {
    throw new ApiError(403, "Support admins cannot change another admin account", "FORBIDDEN");
  }
  target.status = status;
  const user = await target.save();
  if (status === "SUSPENDED" && user.role === "RESPONDER") {
    await ResponderProfile.updateOne({ userId }, { verificationStatus: "SUSPENDED", availabilityStatus: "OFFLINE" });
  }
  return user;
}

export function reports(from?: string, to?: string) {
  const periodEnd = to ? new Date(to) : new Date();
  const periodStart = from ? new Date(from) : new Date(periodEnd.getTime() - 30 * 86_400_000);
  return generateReport(periodStart, periodEnd);
}

export async function auditLogs(query: { page: number; limit: number }) {
  const { skip, limit } = pagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments()
  ]);
  return { items, page: query.page, limit, total, pages: Math.ceil(total / limit) };
}

export function getActiveIncidents() {
  return Alert.find({ status: { $in: activeAlertStatuses } })
    .sort({ createdAt: -1 })
    .populate("userId", "fullName phone")
    .populate("assignedResponderId", "fullName phone")
    .lean();
}

export async function getIncidentDetails(alertId: string) {
  const alert = await Alert.findById(alertId)
    .populate("userId", "fullName phone profile")
    .populate("assignedResponderId", "fullName phone")
    .lean();
  if (!alert) throw new ApiError(404, "Incident not found", "INCIDENT_NOT_FOUND");
  const AlertLocationUpdate = (await import("../alerts/alert-location-update.model")).AlertLocationUpdate;
  const locationTrail = await AlertLocationUpdate.find({ alertId })
    .sort({ capturedAt: 1 })
    .lean();
  return {
    ...alert,
    locationTrail
  };
}

export async function assignResponder(alertId: string, responderId: string) {
  const alert = await Alert.findOne({ _id: alertId, status: { $in: activeAlertStatuses } });
  if (!alert) throw new ApiError(404, "Active incident not found", "INCIDENT_NOT_FOUND");
  const profile = await ResponderProfile.findOne({
    userId: responderId,
    verificationStatus: "VERIFIED"
  });
  if (!profile) throw new ApiError(400, "Responder is not verified or not found", "RESPONDER_NOT_AVAILABLE");
  if (profile.availabilityStatus === "BUSY") {
    throw new ApiError(400, "Responder is currently busy", "RESPONDER_BUSY");
  }
  if (alert.assignedResponderId) {
    const oldResponderId = alert.assignedResponderId.toString();
    await ResponderProfile.updateOne({ userId: oldResponderId }, { availabilityStatus: "AVAILABLE" });
  }
  alert.status = "RESPONDER_ASSIGNED";
  alert.assignedResponderId = responderId as any;
  alert.acceptedAt = new Date();
  await alert.save();
  profile.availabilityStatus = "BUSY";
  await profile.save();

  const { createInAppNotification } = await import("../notifications/notification.service");
  const responderUser = await User.findById(responderId).select("fullName").lean();
  const responderName = responderUser?.fullName || "A responder";
  await createInAppNotification({
    userId: alert.userId.toString(),
    title: "Responder Assigned",
    message: `An administrator has assigned responder ${responderName} to your alert.`,
    type: "ALERT_ASSIGNED",
    alertId: alert._id.toString()
  });
  await createInAppNotification({
    userId: responderId,
    title: "New SOS Alert Assigned",
    message: `An administrator has assigned you to SOS Alert.`,
    type: "ALERT_ASSIGNED",
    alertId: alert._id.toString()
  });

  const payload = { alertId, responderId, status: alert.status, acceptedAt: alert.acceptedAt };
  const { emitToRoom } = await import("../../sockets/socket.service");
  emitToRoom(`user:${alert.userId.toString()}`, "alert:assigned", payload);
  emitToRoom(`alert:${alertId}`, "alert:assigned", payload);
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_ASSIGNED", alertId });
  return alert;
}

export async function updateIncidentStatus(alertId: string, status: string, note?: string, auth?: { userId: string; role: string }) {
  const alert = await Alert.findOne({ _id: alertId, status: { $in: activeAlertStatuses } });
  if (!alert) throw new ApiError(404, "Active incident not found", "INCIDENT_NOT_FOUND");
  const { assertAlertTransition } = await import("../alerts/alert-state");
  assertAlertTransition(alert.status as any, status as any);
  alert.status = status as any;
  if (status === "ESCALATED" && note) alert.escalationNotes = note;
  await alert.save();

  const { createInAppNotification } = await import("../notifications/notification.service");
  await createInAppNotification({
    userId: alert.userId.toString(),
    title: "SOS Status Updated",
    message: `An administrator updated your SOS status to ${status}.`,
    type: "STATUS_UPDATED",
    alertId: alert._id.toString()
  });
  if (alert.assignedResponderId) {
    await createInAppNotification({
      userId: alert.assignedResponderId.toString(),
      title: "SOS Status Updated",
      message: `An administrator updated the SOS status to ${status}.`,
      type: "STATUS_UPDATED",
      alertId: alert._id.toString()
    });
  }

  const payload = { alertId, status, updatedBy: auth?.role || "ADMIN", updatedAt: alert.updatedAt, note };
  const { emitToRoom } = await import("../../sockets/socket.service");
  emitToRoom(`user:${alert.userId.toString()}`, "alert:status_updated", payload);
  emitToRoom(`alert:${alertId}`, "alert:status_updated", payload);
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_STATUS_UPDATED", alertId });
  return alert;
}

export async function closeIncident(alertId: string, reason: string, auth?: { userId: string; role: string }) {
  const alert = await Alert.findOne({ _id: alertId, status: { $in: activeAlertStatuses } });
  if (!alert) throw new ApiError(404, "Active incident not found", "INCIDENT_NOT_FOUND");
  const { assertAlertTransition } = await import("../alerts/alert-state");
  assertAlertTransition(alert.status as any, "CLOSED");
  alert.status = "CLOSED";
  alert.closureReason = reason;
  alert.closedAt = new Date();
  alert.closedBy = auth?.userId as any;
  await alert.save();
  if (alert.assignedResponderId) {
    await ResponderProfile.updateOne({ userId: alert.assignedResponderId }, { availabilityStatus: "AVAILABLE" });
  }

  const { createInAppNotification } = await import("../notifications/notification.service");
  await createInAppNotification({
    userId: alert.userId.toString(),
    title: "SOS Alert Closed",
    message: `An administrator closed your SOS alert. Reason: ${reason}`,
    type: "ALERT_CLOSED",
    alertId: alert._id.toString()
  });
  if (alert.assignedResponderId) {
    await createInAppNotification({
      userId: alert.assignedResponderId.toString(),
      title: "SOS Alert Closed",
      message: `The SOS alert you were assigned to has been closed by an administrator. Reason: ${reason}`,
      type: "ALERT_CLOSED",
      alertId: alert._id.toString()
    });
  }

  const payload = { alertId, status: "CLOSED", closedAt: alert.closedAt, closureReason: reason };
  const { emitToRoom } = await import("../../sockets/socket.service");
  emitToRoom(`user:${alert.userId.toString()}`, "alert:closed", payload);
  emitToRoom(`alert:${alertId}`, "alert:closed", payload);
  emitToRoom("admin:city:global", "admin:dashboard_updated", { reason: "ALERT_CLOSED", alertId });
  return alert;
}
