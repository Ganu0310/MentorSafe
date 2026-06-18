import { Schema, model } from "mongoose";

const notificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: [
      "ALERT_TRIGGERED",
      "ALERT_ASSIGNED",
      "STATUS_UPDATED",
      "ALERT_CLOSED",
      "TEST_ALERT",
      "SAFE_WALK_STARTED",
      "SAFE_WALK_COMPLETED",
      "TIMER_WARNING",
      "TIMER_EXPIRED"
    ],
    required: true
  },
  alertId: { type: Schema.Types.ObjectId, ref: "Alert" },
  isRead: { type: Boolean, default: false, index: true }
}, { timestamps: true, versionKey: false });

notificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification = model("Notification", notificationSchema);
