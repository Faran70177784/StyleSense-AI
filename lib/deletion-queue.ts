import { deleteCloudinaryImage, type CloudinaryDeleteResult } from "@/lib/cloudinary";
import { PendingDeletion } from "@/models/PendingDeletion";

export type DeletionReason =
  | "analysis_delete"
  | "tryon_delete"
  | "account_delete"
  | "consent_withdrawal";

export interface ReliableDeletionSummary {
  allDeleted: boolean;
  /** True ONLY if every remote asset was either deleted OR durably persisted in PendingDeletion. */
  safeToDeleteLocalReferences: boolean;
  attemptedCount: number;
  deletedCount: number;
  failedPublicIds: string[];
  queuedForRetryCount: number;
  untrackedFailedPublicIds: string[];
  remoteDeletionStatus: "none" | "completed" | "pending_retry" | "queue_failed";
}

export type DeleteFn = (publicId: string) => Promise<CloudinaryDeleteResult>;
export type EnqueueFn = (item: {
  publicId: string;
  reason: DeletionReason;
  lastError: string;
  nextRetryAt: Date;
}) => Promise<void>;

const DEFAULT_MAX_ATTEMPTS = 8;
const LEASE_MS = 5 * 60 * 1000; // 5-minute lease lock per worker claim

/**
 * Exponential backoff: 15m, 30m, 1h, 2h, 4h, 8h, 16h, capped at 24h.
 */
export function computeRetryBackoffMs(attempts: number): number {
  const baseMs = 15 * 60 * 1000;
  const maxMs = 24 * 60 * 60 * 1000;
  return Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, attempts - 1)));
}

async function defaultEnqueuePendingDeletion(item: {
  publicId: string;
  reason: DeletionReason;
  lastError: string;
  nextRetryAt: Date;
}): Promise<void> {
  // Idempotent upsert: avoid duplicate pending rows for the same publicId
  await PendingDeletion.findOneAndUpdate(
    { publicId: item.publicId, status: "pending" },
    {
      $set: {
        lastError: item.lastError,
        nextRetryAt: item.nextRetryAt,
      },
      $setOnInsert: {
        publicId: item.publicId,
        deliveryType: "authenticated",
        resourceType: "image",
        reason: item.reason,
        attempts: 2,
        maxAttempts: DEFAULT_MAX_ATTEMPTS,
        status: "pending",
        lockedUntil: null,
      },
    },
    { upsert: true, new: true }
  );
}

/**
 * Attempts remote Cloudinary deletion for every stored asset with one immediate retry.
 * Any still-failing asset is persisted into `PendingDeletion`.
 * If persisting the `PendingDeletion` record ALSO fails, the failure is NEVER swallowed:
 * `remoteDeletionStatus` becomes `"queue_failed"` and `safeToDeleteLocalReferences` is `false`,
 * instructing callers to preserve local MongoDB records so no remote asset is orphaned.
 */
export async function deleteRemoteAssetsReliably(
  rawPublicIds: Array<string | undefined | null>,
  reason: DeletionReason,
  options?: {
    deleteFn?: DeleteFn;
    enqueueFn?: EnqueueFn;
    persistPending?: boolean;
  }
): Promise<ReliableDeletionSummary> {
  const publicIds = Array.from(
    new Set(
      rawPublicIds.filter(
        (id): id is string => Boolean(id && id.trim().length > 0 && id !== "ephemeral")
      )
    )
  );

  if (publicIds.length === 0) {
    return {
      allDeleted: true,
      safeToDeleteLocalReferences: true,
      attemptedCount: 0,
      deletedCount: 0,
      failedPublicIds: [],
      queuedForRetryCount: 0,
      untrackedFailedPublicIds: [],
      remoteDeletionStatus: "none",
    };
  }

  const execDelete = options?.deleteFn ?? deleteCloudinaryImage;
  const enqueue = options?.enqueueFn ?? defaultEnqueuePendingDeletion;
  const persistPending = options?.persistPending ?? true;

  let deletedCount = 0;
  const failed: Array<{ publicId: string; error: string }> = [];

  for (const publicId of publicIds) {
    let result = await execDelete(publicId);
    if (!result.ok) {
      result = await execDelete(publicId);
    }

    if (result.ok) {
      deletedCount += 1;
    } else {
      failed.push({
        publicId,
        error: result.error || "Remote asset deletion failed",
      });
    }
  }

  let queuedForRetryCount = 0;
  const untrackedFailedPublicIds: string[] = [];

  if (failed.length > 0) {
    const nextRetryAt = new Date(Date.now() + computeRetryBackoffMs(2));
    for (const item of failed) {
      if (!persistPending) {
        queuedForRetryCount += 1;
        continue;
      }
      try {
        await enqueue({
          publicId: item.publicId,
          reason,
          lastError: item.error,
          nextRetryAt,
        });
        queuedForRetryCount += 1;
      } catch (queueErr) {
        console.error(
          "CRITICAL: Failed to persist PendingDeletion record for",
          item.publicId,
          queueErr instanceof Error ? queueErr.message : queueErr
        );
        untrackedFailedPublicIds.push(item.publicId);
      }
    }
  }

  const allDeleted = failed.length === 0;
  const safeToDeleteLocalReferences = untrackedFailedPublicIds.length === 0;
  const remoteDeletionStatus: ReliableDeletionSummary["remoteDeletionStatus"] = allDeleted
    ? "completed"
    : safeToDeleteLocalReferences
    ? "pending_retry"
    : "queue_failed";

  return {
    allDeleted,
    safeToDeleteLocalReferences,
    attemptedCount: publicIds.length,
    deletedCount,
    failedPublicIds: failed.map((f) => f.publicId),
    queuedForRetryCount,
    untrackedFailedPublicIds,
    remoteDeletionStatus,
  };
}

export interface PendingDeletionJobRecord {
  id: string;
  publicId: string;
  attempts: number;
  maxAttempts: number;
}

export interface PendingDeletionStore {
  claimNext(now: Date, leaseUntil: Date): Promise<PendingDeletionJobRecord | null>;
  markCompleted(id: string, completedAt: Date): Promise<void>;
  markRetryOrFailed(
    id: string,
    update: {
      attempts: number;
      status: "pending" | "failed";
      lastError: string;
      nextRetryAt: Date;
      permanentlyFailedAt?: Date;
    }
  ): Promise<void>;
}

const mongoPendingDeletionStore: PendingDeletionStore = {
  async claimNext(now: Date, leaseUntil: Date) {
    const doc = await PendingDeletion.findOneAndUpdate(
      {
        status: "pending",
        nextRetryAt: { $lte: now },
        $or: [
          { lockedUntil: { $exists: false } },
          { lockedUntil: null },
          { lockedUntil: { $lte: now } },
        ],
      },
      { $set: { lockedUntil: leaseUntil } },
      { sort: { nextRetryAt: 1 }, new: true }
    ).lean();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      publicId: doc.publicId,
      attempts: doc.attempts,
      maxAttempts: doc.maxAttempts ?? DEFAULT_MAX_ATTEMPTS,
    };
  },
  async markCompleted(id: string, completedAt: Date) {
    await PendingDeletion.findByIdAndUpdate(id, {
      $set: { status: "completed", completedAt, lockedUntil: null },
    });
  },
  async markRetryOrFailed(id, update) {
    await PendingDeletion.findByIdAndUpdate(id, {
      $set: {
        attempts: update.attempts,
        status: update.status,
        lastError: update.lastError,
        nextRetryAt: update.nextRetryAt,
        lockedUntil: null,
        ...(update.permanentlyFailedAt ? { permanentlyFailedAt: update.permanentlyFailedAt } : {}),
      },
    });
  },
};

export interface WorkerRunReport {
  claimed: number;
  completed: number;
  rescheduled: number;
  permanentlyFailed: number;
}

/**
 * Lease-locked PendingDeletion retry worker.
 * Atomically claims due records with a 5-minute lease so concurrent workers cannot
 * process the same record simultaneously, applies exponential backoff on failure,
 * and marks records permanently `"failed"` after `maxAttempts`.
 */
export async function processPendingDeletions(options?: {
  batchSize?: number;
  now?: Date;
  deleteFn?: DeleteFn;
  store?: PendingDeletionStore;
}): Promise<WorkerRunReport> {
  const batchSize = Math.min(100, Math.max(1, options?.batchSize ?? 25));
  const now = options?.now ?? new Date();
  const leaseUntil = new Date(now.getTime() + LEASE_MS);
  const execDelete = options?.deleteFn ?? deleteCloudinaryImage;
  const store = options?.store ?? mongoPendingDeletionStore;

  const report: WorkerRunReport = {
    claimed: 0,
    completed: 0,
    rescheduled: 0,
    permanentlyFailed: 0,
  };

  for (let i = 0; i < batchSize; i++) {
    const job = await store.claimNext(now, leaseUntil);
    if (!job) break;
    report.claimed += 1;

    const result = await execDelete(job.publicId);
    if (result.ok) {
      await store.markCompleted(job.id, new Date());
      report.completed += 1;
      continue;
    }

    const nextAttempts = job.attempts + 1;
    const exhausted = nextAttempts >= job.maxAttempts;
    const nextRetryAt = new Date(now.getTime() + computeRetryBackoffMs(nextAttempts));

    await store.markRetryOrFailed(job.id, {
      attempts: nextAttempts,
      status: exhausted ? "failed" : "pending",
      lastError: result.error || "Cloudinary deletion retry failed",
      nextRetryAt,
      permanentlyFailedAt: exhausted ? new Date() : undefined,
    });

    if (exhausted) {
      report.permanentlyFailed += 1;
    } else {
      report.rescheduled += 1;
    }
  }

  return report;
}
