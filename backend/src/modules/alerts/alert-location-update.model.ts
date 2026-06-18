import { Schema, model } from "mongoose";

const alertLocationUpdateSchema = new Schema({
  alertId: { type: Schema.Types.ObjectId, ref: "Alert", required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  location: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }
  },
  accuracy: { type: Number, min: 0 },
  capturedAt: { type: Date, required: true },
  purgeAt: { type: Date, required: true, expires: 0 }
}, { timestamps: true, versionKey: false });

alertLocationUpdateSchema.index({ alertId: 1, capturedAt: 1 });
alertLocationUpdateSchema.index({ location: "2dsphere" });

export const AlertLocationUpdate = model("AlertLocationUpdate", alertLocationUpdateSchema);
