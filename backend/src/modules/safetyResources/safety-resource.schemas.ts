import { z } from "zod";
import { resourceTypes, resourceVerificationStatuses } from "./safety-resource.model";

const resourceObjectSchema = z.object({
  name: z.string().trim().min(2).max(200),
  resourceType: z.enum(resourceTypes),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.email().optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  sourceUrl: z.url(),
  sourcePublisher: z.string().trim().min(2).max(200),
  sourceTitle: z.string().trim().max(300).optional().nullable(),
  sourceType: z.enum(["official", "government_dataset", "open_map", "verified_partner", "media_api"]),
  licenseOrTerms: z.string().trim().max(500).optional().nullable(),
  verificationStatus: z.enum(resourceVerificationStatuses).default("NEEDS_REVIEW"),
  lastVerifiedAt: z.iso.datetime().optional().nullable(),
  imageUrl: z.url().optional().nullable(),
  imageSourceUrl: z.url().optional().nullable(),
  imageLicense: z.string().trim().max(200).optional().nullable(),
  imageAttribution: z.string().trim().max(300).optional().nullable(),
  isActive: z.boolean().default(true)
});

const requireVerificationMetadata = (
  value: { verificationStatus?: string; lastVerifiedAt?: string | null; licenseOrTerms?: string | null },
  context: z.RefinementCtx
) => {
  if (value.verificationStatus === "VERIFIED" && (!value.lastVerifiedAt || !value.licenseOrTerms)) {
    context.addIssue({
      code: "custom",
      path: ["verificationStatus"],
      message: "Verified resources require lastVerifiedAt and licenseOrTerms"
    });
  }
};

const requireCoordinatePair = (
  value: { latitude?: number; longitude?: number },
  context: z.RefinementCtx
) => {
  if ((value.latitude === undefined) !== (value.longitude === undefined)) {
    context.addIssue({
      code: "custom",
      path: ["latitude"],
      message: "Latitude and longitude must be provided together"
    });
  }
};

export const createResourceSchema = resourceObjectSchema.superRefine(requireVerificationMetadata);
export const updateResourceSchema = resourceObjectSchema.partial()
  .superRefine(requireVerificationMetadata)
  .superRefine(requireCoordinatePair);
export const listResourcesQuerySchema = z.object({
  city: z.string().trim().max(100).optional(),
  type: z.enum(resourceTypes).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  adminView: z.string().optional(),
  verificationStatus: z.string().optional(),
  isActive: z.string().optional()
});
export const nearbyResourcesQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(50).default(10),
  type: z.enum(resourceTypes).optional(),
  limit: z.coerce.number().int().positive().max(100).default(20)
});
