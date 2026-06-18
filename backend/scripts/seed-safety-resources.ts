import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "csv-parse/sync";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDatabase, disconnectDatabase } from "../src/db/mongoose";
import { env } from "../src/config/env";
import { logger } from "../src/config/logger";
import { SafetyResource, resourceTypes } from "../src/modules/safetyResources/safety-resource.model";
import { User } from "../src/modules/users/user.model";

const rowSchema = z.object({
  name: z.string().trim().min(2),
  resourceType: z.enum(resourceTypes),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  city: z.string().trim().min(1),
  state: z.string().optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  sourceUrl: z.url(),
  sourcePublisher: z.string().trim().min(2),
  sourceTitle: z.string().trim().min(2),
  sourceType: z.enum(["official", "government_dataset", "open_map", "verified_partner", "media_api"]),
  licenseOrTerms: z.string().trim().min(1),
  lastVerifiedAt: z.iso.datetime(),
  verificationStatus: z.literal("VERIFIED"),
  imageUrl: z.string().optional(),
  imageSourceUrl: z.string().optional(),
  imageLicense: z.string().optional(),
  imageAttribution: z.string().optional()
});

async function verifySourceReachable(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(10_000) });
    return response.ok || response.status === 405;
  } catch {
    return false;
  }
}

async function run(): Promise<void> {
  const fileArgument = process.argv[2];
  if (!fileArgument) {
    throw new Error("Usage: npm run seed:resources -- <verified-resources.csv>");
  }
  if (!env.SEED_VERIFIED_BY || !mongoose.isObjectIdOrHexString(env.SEED_VERIFIED_BY)) {
    throw new Error("SEED_VERIFIED_BY must contain the approving admin user ID");
  }
  const inputPath = resolve(fileArgument);
  const csv = await readFile(inputPath, "utf8");
  const rawRows = parse(csv, { columns: true, skip_empty_lines: true, trim: true }) as Record<string, string>[];
  const rows = rawRows.map((row, index) => {
    const result = rowSchema.safeParse(row);
    if (!result.success) {
      throw new Error(`Invalid row ${index + 2}: ${z.prettifyError(result.error)}`);
    }
    return result.data;
  });

  await connectDatabase();
  const approver = await User.findOne({
    _id: env.SEED_VERIFIED_BY,
    role: { $in: ["SUPPORT_ADMIN", "SUPER_ADMIN"] },
    status: "ACTIVE"
  }).lean();
  if (!approver) throw new Error("SEED_VERIFIED_BY must reference an active admin");

  let imported = 0;
  let skipped = 0;
  for (const row of rows) {
    if (env.NODE_ENV === "production" && !(await verifySourceReachable(row.sourceUrl))) {
      throw new Error(`Source was not reachable: ${row.sourceUrl}`);
    }
    const duplicate = await SafetyResource.exists({
      sourceUrl: row.sourceUrl,
      name: row.name,
      city: row.city
    });
    if (duplicate) {
      skipped += 1;
      continue;
    }
    await SafetyResource.create({
      ...row,
      location: { type: "Point", coordinates: [row.longitude, row.latitude] },
      verifiedBy: env.SEED_VERIFIED_BY,
      lastVerifiedAt: new Date(row.lastVerifiedAt)
    });
    imported += 1;
  }
  logger.info({ inputPath, imported, skipped, total: rows.length }, "Verified safety resource seed complete");
}

void run()
  .then(disconnectDatabase)
  .catch(async (error) => {
    logger.error({ err: error }, "Safety resource seed failed");
    await disconnectDatabase().catch(() => undefined);
    process.exitCode = 1;
  });
