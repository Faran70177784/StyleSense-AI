import mongoose from "mongoose";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { AdminAuditLog, type AdminAuditTargetType } from "@/models/AdminAuditLog";

export interface RecordAuditInput {
  actorId?: string;
  actorEmail: string;
  action: string;
  targetType: AdminAuditTargetType;
  targetId: string;
  summary: string;
}

/**
 * Appends an immutable entry to the AdminAuditLog collection.
 * Never logs passwords, tokens, or private user images.
 */
export async function recordAdminAudit(input: RecordAuditInput): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    await connectDB();
    const doc = await AdminAuditLog.create({
      actorId:
        input.actorId && mongoose.Types.ObjectId.isValid(input.actorId)
          ? new mongoose.Types.ObjectId(input.actorId)
          : undefined,
      actorEmail: input.actorEmail.toLowerCase().trim(),
      action: input.action.trim().slice(0, 80),
      targetType: input.targetType,
      targetId: input.targetId.trim().slice(0, 120),
      summary: input.summary.trim().slice(0, 400),
    });
    return doc._id.toString();
  } catch (err) {
    console.error("Failed to record AdminAuditLog:", err instanceof Error ? err.message : "unknown");
    return null;
  }
}
