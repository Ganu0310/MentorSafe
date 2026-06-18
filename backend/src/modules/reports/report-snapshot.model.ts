import { Schema, model } from "mongoose";

const reportSnapshotSchema = new Schema({
  reportType: { type: String, required: true, index: true },
  scope: { type: String, required: true, default: "GLOBAL" },
  periodStart: { type: Date, required: true },
  periodEnd: { type: Date, required: true },
  generatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  metrics: { type: Schema.Types.Mixed, required: true },
  generatedAt: { type: Date, default: Date.now }
}, { timestamps: true, versionKey: false });

reportSnapshotSchema.index({ reportType: 1, scope: 1, periodEnd: -1 });

export const ReportSnapshot = model("ReportSnapshot", reportSnapshotSchema);
