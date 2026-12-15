import mongoose from "mongoose";
import { ConsentRecord } from "@/models/ConsentRecord";

export const CONSENT_VERSION = "v1.1";

export interface ConsentFlags {
  processForAnalysis: boolean;
  storeImageForHistory: boolean;
  externalGenerativePreview: boolean;
  academicEvaluationUse: boolean;
  withdrawnAt?: Date | string | null;
}

/**
 * Default consent state: ALL permissions default to false (explicit opt-in only).
 */
export const DEFAULT_CONSENT_FLAGS: Readonly<Omit<ConsentFlags, "withdrawnAt">> = {
  processForAnalysis: false,
  storeImageForHistory: false,
  externalGenerativePreview: false,
  academicEvaluationUse: false,
};

export interface ConsentRecordLike extends ConsentFlags {
  userId?: { toString(): string } | string | null;
  sessionId?: { toString(): string } | string | null;
}

export function hasActiveProcessingConsent(record: ConsentFlags | null | undefined): boolean {
  return Boolean(record && !record.withdrawnAt && record.processForAnalysis === true);
}

/**
 * Strictly verifies that a consent record:
 * 1. Exists and is not withdrawn,
 * 2. Belongs to the exact authenticated userId,
 * 3. Is bound to the exact requested sessionId, and
 * 4. Explicitly grants `processForAnalysis === true`.
 */
export function verifySessionProcessingConsent(
  record: ConsentRecordLike | null | undefined,
  expectedUserId: string,
  expectedSessionId: string
): boolean {
  if (!record || record.withdrawnAt || record.processForAnalysis !== true) {
    return false;
  }
  const recUserId = record.userId ? record.userId.toString() : "";
  const recSessionId = record.sessionId ? record.sessionId.toString() : "";
  return recUserId === expectedUserId && recSessionId === expectedSessionId;
}

export function hasActiveStorageConsent(record: ConsentFlags | null | undefined): boolean {
  return hasActiveProcessingConsent(record) && record?.storeImageForHistory === true;
}

export function hasActiveExternalTryOnConsent(record: ConsentFlags | null | undefined): boolean {
  return hasActiveProcessingConsent(record) && record?.externalGenerativePreview === true;
}

/**
 * Queries MongoDB for the latest active (non-withdrawn) consent record for a specific
 * authenticated user and analysis session.
 */
export async function getActiveSessionConsent(userId: string, sessionId: string) {
  if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(sessionId)) {
    return null;
  }
  return ConsentRecord.findOne({
    userId,
    sessionId,
    withdrawnAt: { $exists: false },
  })
    .sort({ createdAt: -1 })
    .lean();
}
