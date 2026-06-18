import type { Request } from "express";
import { AuditLog } from "./audit-log.model";
import { logger } from "../../config/logger";

type AuditInput = {
  actorId?: string;
  actorRole?: string;
  action: string;
  targetType: string;
  targetId?: string;
  result?: "SUCCESS" | "DENIED" | "FAILURE";
  metadata?: Record<string, unknown>;
  request?: Request;
};

export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    await AuditLog.create({
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      result: input.result ?? "SUCCESS",
      ip: input.request?.ip,
      userAgent: input.request?.get("user-agent"),
      metadata: input.metadata
    });
  } catch (error) {
    logger.error({ err: error, action: input.action }, "Failed to persist audit log");
  }
}
