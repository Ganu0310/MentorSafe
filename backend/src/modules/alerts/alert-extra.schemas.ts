import { z } from "zod";
import { objectIdSchema } from "../../utils/object-id";

export const startSafeWalkSchema = z.object({
  destinationName: z.string().trim().min(2).max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  etaMinutes: z.number().int().positive().max(1440), // max 24 hours
  sharedContactIds: z.array(objectIdSchema).default([])
});

export const updateSafeWalkLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().optional()
});

export const startSafetyTimerSchema = z.object({
  durationMs: z.number().int().positive().max(86_400_000), // max 24 hours
  pin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits")
});

export const stopSafetyTimerSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits")
});

export const extendSafetyTimerSchema = z.object({
  additionalMs: z.number().int().positive().max(86_400_000),
  pin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits")
});
