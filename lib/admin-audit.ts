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
  changesSummary?: string;
  metadata?: Record<string, unknown>;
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
      changesSummary: input.changesSummary?.trim().slice(0, 600),
      metadata: input.metadata,
    });
    return doc._id.toString();
  } catch (err) {
    console.error("Failed to record AdminAuditLog:", err instanceof Error ? err.message : "unknown");
    return null;
  }
}

export function buildAdminAuditFilter(searchParams: URLSearchParams): Record<string, unknown> {
  const targetType = (searchParams.get("targetType") || "").trim();
  const action = (searchParams.get("action") || "").trim();
  const actor = (searchParams.get("actor") || "").trim();
  const search = (searchParams.get("search") || "").trim();
  const from = (searchParams.get("from") || "").trim();
  const to = (searchParams.get("to") || "").trim();

  const filter: Record<string, unknown> = {};
  if (
    targetType === "system_config" ||
    targetType === "user" ||
    targetType === "style" ||
    targetType === "celebrity" ||
    targetType === "barber_card" ||
    targetType === "rate_limit" ||
    targetType === "salon"
  ) {
    filter.targetType = targetType;
  }
  if (action) {
    const escaped = action.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.action = { $regex: escaped, $options: "i" };
  }
  if (actor) {
    const escaped = actor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.actorEmail = { $regex: escaped, $options: "i" };
  }
  if (from || to) {
    const dateRange: Record<string, Date> = {};
    if (from) {
      const d = new Date(from);
      if (!Number.isNaN(d.getTime())) dateRange.$gte = d;
    }
    if (to) {
      const d = new Date(to);
      if (!Number.isNaN(d.getTime())) {
        d.setUTCHours(23, 59, 59, 999);
        dateRange.$lte = d;
      }
    }
    if (Object.keys(dateRange).length > 0) filter.createdAt = dateRange;
  }
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { actorEmail: { $regex: escaped, $options: "i" } },
      { action: { $regex: escaped, $options: "i" } },
      { summary: { $regex: escaped, $options: "i" } },
      { changesSummary: { $regex: escaped, $options: "i" } },
    ];
  }
  return filter;
}
