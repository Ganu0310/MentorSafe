import { z } from "zod";
import { availabilityStatuses, responderTypes } from "./responder-profile.model";

export const updateResponderSchema = z.object({
  responderType: z.enum(responderTypes).optional(),
  organizationName: z.string().trim().max(160).optional().nullable(),
  serviceCity: z.string().trim().max(100).optional().nullable()
}).strict();

export const responderLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180)
});

export const availabilitySchema = z.object({ status: z.enum(availabilityStatuses) });
export const nearbyAlertsQuerySchema = z.object({
  radiusKm: z.coerce.number().positive().max(50).optional()
});
export const verificationDocumentSchema = z.object({
  documentType: z.enum(["GOVERNMENT_ID", "ORGANIZATION_ID", "TRAINING_CERTIFICATE", "ADDRESS_PROOF"]),
  expiresAt: z.iso.datetime().optional()
});
