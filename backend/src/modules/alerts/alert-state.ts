import type { AlertStatus } from "./alert.model";
import { ApiError } from "../../utils/api-error";

const transitions: Record<AlertStatus, AlertStatus[]> = {
  ACTIVE: ["RESPONDER_ASSIGNED", "ESCALATED", "CANCELLED", "CLOSED", "FALSE_ALARM"],
  RESPONDER_ASSIGNED: ["ON_THE_WAY", "ESCALATED", "CLOSED", "FALSE_ALARM"],
  ON_THE_WAY: ["REACHED", "ESCALATED", "CLOSED", "FALSE_ALARM"],
  REACHED: ["ESCALATED", "CLOSED", "FALSE_ALARM"],
  ESCALATED: ["RESPONDER_ASSIGNED", "ON_THE_WAY", "REACHED", "CLOSED", "FALSE_ALARM"],
  CLOSED: [],
  CANCELLED: [],
  FALSE_ALARM: []
};

export function assertAlertTransition(current: AlertStatus, next: AlertStatus): void {
  if (!transitions[current].includes(next)) {
    throw new ApiError(409, `Alert cannot move from ${current} to ${next}`, "INVALID_ALERT_TRANSITION");
  }
}
