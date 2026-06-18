import { z } from "zod";
import { alertStatuses } from "../alerts/alert.model";

export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.string().optional(),
  city: z.string().trim().max(100).optional()
});
export const alertListQuerySchema = listQuerySchema.extend({
  status: z.enum(alertStatuses).optional()
});
export const verifyResponderSchema = z.object({
  decision: z.enum(["VERIFIED", "REJECTED", "SUSPENDED"]).optional(),
  action: z.enum(["approve", "reject", "suspend"]).optional(),
  reason: z.string().trim().min(5).max(1000).optional()
}).refine((value) => {
  const dec = value.decision || (value.action === "approve" ? "VERIFIED" : value.action === "reject" ? "REJECTED" : value.action === "suspend" ? "SUSPENDED" : undefined);
  return dec !== undefined;
}, {
  message: "Either decision or action is required",
  path: ["decision"]
}).refine((value) => {
  const dec = value.decision || (value.action === "approve" ? "VERIFIED" : value.action === "reject" ? "REJECTED" : value.action === "suspend" ? "SUSPENDED" : undefined);
  return dec === "VERIFIED" || Boolean(value.reason);
}, {
  message: "A reason is required for rejection or suspension",
  path: ["reason"]
}).transform((value) => {
  return {
    decision: value.decision || (value.action === "approve" ? "VERIFIED" : value.action === "reject" ? "REJECTED" : "SUSPENDED"),
    reason: value.reason
  };
});
export const updateUserStatusSchema = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });
export const reportQuerySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional()
}).refine((value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to), {
  message: "from must be before to",
  path: ["from"]
});

import { objectIdSchema } from "../../utils/object-id";
export const assignResponderSchema = z.object({
  responderId: objectIdSchema
});

export const incidentStatusSchema = z.object({
  status: z.enum(alertStatuses),
  note: z.string().trim().max(1000).optional()
});

export const closeIncidentSchema = z.object({
  reason: z.string().trim().min(3).max(1000)
});
