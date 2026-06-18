import { SafetyResource } from "./safety-resource.model";
import { pagination } from "../../utils/pagination";
import { ApiError } from "../../utils/api-error";

type ListQuery = {
  city?: string;
  type?: string;
  page: number;
  limit: number;
  adminView?: string;
  verificationStatus?: string;
  isActive?: string;
};

export async function listVerified(query: ListQuery) {
  const filter: Record<string, unknown> = {};

  if (query.adminView === "true") {
    if (query.verificationStatus) {
      filter.verificationStatus = query.verificationStatus;
    }
    if (query.isActive !== undefined) {
      filter.isActive = query.isActive === "true";
    }
  } else {
    filter.verificationStatus = "VERIFIED";
    filter.isActive = true;
  }

  if (query.city) filter.city = new RegExp(`^${query.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  if (query.type) filter.resourceType = query.type;
  const { skip, limit } = pagination(query.page, query.limit);
  const [items, total] = await Promise.all([
    SafetyResource.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
    SafetyResource.countDocuments(filter)
  ]);
  return { items, page: query.page, limit, total, pages: Math.ceil(total / limit) };
}

export async function nearby(query: {
  latitude: number;
  longitude: number;
  radiusKm: number;
  type?: string;
  limit: number;
}) {
  const filter: Record<string, unknown> = {
    verificationStatus: "VERIFIED",
    isActive: true,
    location: {
      $near: {
        $geometry: { type: "Point", coordinates: [query.longitude, query.latitude] },
        $maxDistance: query.radiusKm * 1000
      }
    }
  };
  if (query.type) filter.resourceType = query.type;
  return SafetyResource.find(filter).limit(query.limit).lean();
}

function normalize(input: Record<string, unknown>, verifiedBy?: string) {
  const { latitude, longitude, ...rest } = input;
  return {
    ...rest,
    ...(latitude !== undefined && longitude !== undefined
      ? { location: { type: "Point", coordinates: [longitude, latitude] } }
      : {}),
    ...(rest.verificationStatus === "VERIFIED"
      ? { verifiedBy, lastVerifiedAt: new Date(rest.lastVerifiedAt as string) }
      : {})
  };
}

export function create(input: Record<string, unknown>, adminId: string) {
  return SafetyResource.create(normalize(input, adminId));
}

export async function update(resourceId: string, input: Record<string, unknown>, adminId: string) {
  const existing = await SafetyResource.findById(resourceId);
  if (!existing) throw new ApiError(404, "Safety resource not found", "RESOURCE_NOT_FOUND");
  const merged = { ...existing.toObject(), ...input };
  if (merged.verificationStatus === "VERIFIED") {
    if (!merged.sourceUrl || !merged.sourcePublisher || !merged.sourceType || !merged.licenseOrTerms || !merged.lastVerifiedAt) {
      throw new ApiError(400, "Verified resources require complete source metadata", "SOURCE_METADATA_REQUIRED");
    }
  }
  existing.set(normalize(input, adminId));
  await existing.save();
  return existing;
}

export async function deactivate(resourceId: string) {
  const resource = await SafetyResource.findByIdAndUpdate(resourceId, { isActive: false }, { new: true });
  if (!resource) throw new ApiError(404, "Safety resource not found", "RESOURCE_NOT_FOUND");
  return resource;
}
