import { Alert } from "../alerts/alert.model";
import { ResponderProfile } from "../responders/responder-profile.model";

export async function generateReport(from: Date, to: Date) {
  const match = { createdAt: { $gte: from, $lte: to } };
  const [summary, statusDistribution, responderStats] = await Promise.all([
    Alert.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalAlerts: { $sum: 1 },
          cancelledAlerts: { $sum: { $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0] } },
          respondedAlerts: { $sum: { $cond: [{ $ne: ["$acceptedAt", null] }, 1, 0] } },
          averageAcceptanceMs: {
            $avg: { $cond: [{ $ne: ["$acceptedAt", null] }, { $subtract: ["$acceptedAt", "$createdAt"] }, null] }
          },
          averageClosureMs: {
            $avg: { $cond: [{ $ne: ["$closedAt", null] }, { $subtract: ["$closedAt", "$createdAt"] }, null] }
          }
        }
      }
    ]),
    Alert.aggregate([
      { $match: match },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    ResponderProfile.aggregate([
      { $group: { _id: "$verificationStatus", count: { $sum: 1 } } }
    ])
  ]);
  const metrics = summary[0] ?? {
    totalAlerts: 0,
    cancelledAlerts: 0,
    respondedAlerts: 0,
    averageAcceptanceMs: null,
    averageClosureMs: null
  };
  return {
    period: { from, to },
    ...metrics,
    cancellationRate: metrics.totalAlerts ? metrics.cancelledAlerts / metrics.totalAlerts : 0,
    responseRate: metrics.totalAlerts ? metrics.respondedAlerts / metrics.totalAlerts : 0,
    statusDistribution,
    responderVerificationDistribution: responderStats
  };
}
