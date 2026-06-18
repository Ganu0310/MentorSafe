import { Schema, model } from "mongoose";

const evidenceSchema = new Schema({
  alertId: { type: Schema.Types.ObjectId, ref: "Alert", required: true, index: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  fileType: {
    type: String,
    enum: ["IMAGE", "AUDIO", "VIDEO", "DOCUMENT"],
    required: true
  },
  filePath: { type: String, required: true },
  fileSize: { type: Number, required: true },
  mimeType: { type: String, required: true },
  capturedAt: { type: Date, default: Date.now }
}, { timestamps: true, versionKey: false });

export const Evidence = model("Evidence", evidenceSchema);
