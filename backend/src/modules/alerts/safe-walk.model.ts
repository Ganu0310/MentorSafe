import { Schema, model } from "mongoose";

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

const safeWalkSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  destinationName: { type: String, required: true, trim: true },
  destinationLocation: { type: pointSchema, required: true },
  estimatedArrivalTime: { type: Date, required: true },
  status: {
    type: String,
    enum: ["ACTIVE", "COMPLETED", "CANCELLED", "ESCALATED", "EXPIRED"],
    default: "ACTIVE",
    index: true
  },
  sharedContacts: [{ type: Schema.Types.ObjectId, ref: "EmergencyContact" }],
  routeTrail: [{
    location: { type: pointSchema, required: true },
    accuracy: Number,
    capturedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true, versionKey: false });

safeWalkSchema.index({ "destinationLocation": "2dsphere" });
safeWalkSchema.index({ "routeTrail.location": "2dsphere" });

export const SafeWalk = model("SafeWalk", safeWalkSchema);
