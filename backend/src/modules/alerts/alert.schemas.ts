import { z } from "zod";
import { alertStatuses } from "./alert.model";

const locationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().max(100_000).optional(),
  capturedAt: z.iso.datetime()
});

export const createSosSchema = z.object({
  triggerMode: z.enum(["INSTANT", "HOLD", "TEST"]).default("HOLD"),
  location: locationSchema,
  addressText: z.string().trim().max(500).optional(),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("HIGH")
});

export const locationUpdateSchema = z.object({ location: locationSchema });
export const cancelAlertSchema = z.object({ reason: z.string().trim().min(5).max(500) });
export const closeAlertSchema = z.object({ reason: z.string().trim().min(5).max(1000) });
export const statusUpdateSchema = z.object({
  status: z.enum(alertStatuses),
  note: z.string().trim().max(1000).optional()
});
export const historyQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(alertStatuses).optional()
});
