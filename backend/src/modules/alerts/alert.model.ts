import { Schema, model } from "mongoose";

export const alertStatuses = [
  "ACTIVE",
  "RESPONDER_ASSIGNED",
  "ON_THE_WAY",
  "REACHED",
  "ESCALATED",
  "CLOSED",
  "CANCELLED",
  "FALSE_ALARM"
] as const;
export type AlertStatus = typeof alertStatuses[number];
export const activeAlertStatuses: AlertStatus[] = [
  "ACTIVE",
  "RESPONDER_ASSIGNED",
  "ON_THE_WAY",
  "REACHED",
  "ESCALATED"
];

const pointSchema = new Schema({
  type: { type: String, enum: ["Point"], default: "Point" },
  coordinates: {
    type: [Number],
    required: true,
    validate: {
      validator: ([longitude, latitude]: number[]) =>
        longitude !== undefined && latitude !== undefined &&
        longitude >= -180 && longitude <= 180 && latitude >= -90 && latitude <= 90,
      message: "Invalid longitude/latitude"
    }
  }
}, { _id: false });

const alertSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  status: { type: String, enum: alertStatuses, default: "ACTIVE", index: true },
  severity: { type: String, enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], default: "HIGH" },
  triggerMode: { type: String, enum: ["INSTANT", "HOLD", "TEST"], default: "HOLD" },
  initialLocation: { type: pointSchema, required: true },
  latestLocation: { type: pointSchema, required: true },
  latestLocationAt: { type: Date, required: true },
  addressText: { type: String, trim: true, maxlength: 500 },
  assignedResponderId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  acceptedAt: Date,
  closedAt: Date,
  closedBy: { type: Schema.Types.ObjectId, ref: "User" },
  closureReason: String,
  cancellationReason: String,
  escalationNotes: String,
  declinedResponderIds: [{ type: Schema.Types.ObjectId, ref: "User" }]
}, { timestamps: true, versionKey: false });

alertSchema.index({ initialLocation: "2dsphere" });
alertSchema.index({ latestLocation: "2dsphere" });
alertSchema.index({ status: 1, createdAt: -1 });
alertSchema.index(
  { userId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: { $in: activeAlertStatuses } } }
);

export const Alert = model("Alert", alertSchema);
