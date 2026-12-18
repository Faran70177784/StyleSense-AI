import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { todayDateKey } from "@/lib/utils";
import { RateLimit } from "@/models/RateLimit";
import { User } from "@/models/User";

export const DAILY_ANALYSIS_LIMIT = 10;
export const DAILY_TRYON_LIMIT = Math.max(
  1,
  Number(process.env.DAILY_EXPERIMENTAL_TRYON_LIMIT) || 5
);
export const DAILY_EXPERIMENTAL_TRYON_LIMIT = DAILY_TRYON_LIMIT;
/**
 * Separate daily quota for saving browser-rendered hair-colour previews to Cloudinary.
 * Protects free-tier Cloudinary storage/upload credits without consuming the experimental
 * generative AI try-on quota. Local browser previewing itself remains unlimited.
 */
export const DAILY_COLOR_PREVIEW_SAVE_LIMIT = Math.max(
  1,
  Number(process.env.DAILY_COLOR_PREVIEW_SAVE_LIMIT) || 15
);
export const DAILY_ASSISTANT_MESSAGE_LIMIT = Math.max(
  1,
  Number(process.env.DAILY_ASSISTANT_MESSAGE_LIMIT) || 30
);

/**
 * Non-mutating lookup of a user's current daily quota usage for UI capability badges.
 */
export async function getDailyQuotaUsage(
  userId: string,
  quotaType: "analysis" | "tryon" | "color_preview" | "assistant",
  limit: number
): Promise<{ used: number; limit: number; remaining: number }> {
  if (!isDatabaseConfigured()) {
    return { used: 0, limit, remaining: limit };
  }
  try {
    await connectDB();
    const key = `quota:${quotaType}:${userId}:${todayDateKey()}`;
    const doc = await RateLimit.findOne({ key }).select("count").lean();
    const used = Math.min(limit, Math.max(0, doc?.count ?? 0));
    return {
      used,
      limit,
      remaining: Math.max(0, limit - used),
    };
  } catch {
    return { used: 0, limit, remaining: limit };
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  code?: "RATE_LIMITED" | "RATE_LIMIT_UNAVAILABLE";
}

export interface AtomicQuotaResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  code?: "DAILY_LIMIT_REACHED" | "QUOTA_UNAVAILABLE";
}

/**
 * Shared, persistent serverless-safe rate limiter backed by MongoDB with a TTL index.
 * Defaults to FAIL-CLOSED (`failClosed: true`) for security-sensitive and expensive operations
 * so database failures never silently bypass rate limits.
 */
export async function checkPersistentRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  options?: { failClosed?: boolean }
): Promise<RateLimitResult> {
  const failClosed = options?.failClosed ?? true;

  if (!isDatabaseConfigured()) {
    if (failClosed) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: 60,
        code: "RATE_LIMIT_UNAVAILABLE",
      };
    }
    return { allowed: true, remaining: maxRequests, retryAfterSec: 0 };
  }

  try {
    await connectDB();
    const nowMs = Date.now();
    const bucket = Math.floor(nowMs / windowMs);
    const bucketKey = `${key}:w:${bucket}`;
    const windowEndsAt = new Date((bucket + 1) * windowMs + 60_000);

    const doIncrement = () =>
      RateLimit.findOneAndUpdate(
        { key: bucketKey },
        {
          $inc: { count: 1 },
          $setOnInsert: { expiresAt: windowEndsAt },
        },
        { upsert: true, new: true }
      ).lean();

    let doc;
    try {
      doc = await doIncrement();
    } catch {
      // Retry once if two concurrent serverless invocations raced on initial upsert
      doc = await doIncrement();
    }

    if (!doc) {
      return failClosed
        ? { allowed: false, remaining: 0, retryAfterSec: 60, code: "RATE_LIMIT_UNAVAILABLE" }
        : { allowed: true, remaining: maxRequests, retryAfterSec: 0 };
    }

    if (doc.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil(((bucket + 1) * windowMs - nowMs) / 1000));
      return { allowed: false, remaining: 0, retryAfterSec, code: "RATE_LIMITED" };
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - doc.count),
      retryAfterSec: 0,
    };
  } catch (err) {
    console.error("Persistent rate limiter error:", err);
    if (failClosed) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: 60,
        code: "RATE_LIMIT_UNAVAILABLE",
      };
    }
    return { allowed: true, remaining: maxRequests, retryAfterSec: 0 };
  }
}

/**
 * Atomic per-user daily quota enforcement backed by MongoDB `$inc`.
 * Because MongoDB document-level `$inc` is atomic, concurrent requests cannot bypass
 * the configured daily limit. Fails closed (`QUOTA_UNAVAILABLE`) if enforcement cannot run.
 */
export async function consumeAtomicDailyQuota(
  userId: string,
  quotaType: "analysis" | "tryon" | "color_preview" | "assistant",
  limit: number
): Promise<AtomicQuotaResult> {
  if (!isDatabaseConfigured()) {
    return { allowed: false, used: 0, limit, remaining: 0, code: "QUOTA_UNAVAILABLE" };
  }

  try {
    await connectDB();
    const dateKey = todayDateKey();
    const key = `quota:${quotaType}:${userId}:${dateKey}`;
    const expiresAt = new Date(Date.now() + 26 * 60 * 60 * 1000);

    const doc = await RateLimit.findOneAndUpdate(
      { key },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt },
      },
      { upsert: true, new: true }
    ).lean();

    if (!doc) {
      return { allowed: false, used: 0, limit, remaining: 0, code: "QUOTA_UNAVAILABLE" };
    }

    if (doc.count > limit) {
      // Roll back the excess increment so reported usage stays accurate
      await RateLimit.updateOne({ key }, { $inc: { count: -1 } }).catch(() => {});
      return {
        allowed: false,
        used: limit,
        limit,
        remaining: 0,
        code: "DAILY_LIMIT_REACHED",
      };
    }

    // Mirror updated usage onto User.dailyQuota for dashboard/profile display
    const userDoc = await User.findById(userId).select("dailyQuota").lean();
    const sameDay = userDoc?.dailyQuota?.dateKey === dateKey;
    const analysisCount =
      quotaType === "analysis" ? doc.count : sameDay ? userDoc?.dailyQuota?.analysisCount ?? 0 : 0;
    const tryOnCount =
      quotaType === "tryon" ? doc.count : sameDay ? userDoc?.dailyQuota?.tryOnCount ?? 0 : 0;
    const colorPreviewCount =
      quotaType === "color_preview"
        ? doc.count
        : sameDay
        ? userDoc?.dailyQuota?.colorPreviewCount ?? 0
        : 0;

    await User.findByIdAndUpdate(userId, {
      $set: {
        dailyQuota: {
          dateKey,
          analysisCount,
          tryOnCount,
          colorPreviewCount,
        },
      },
    }).catch(() => {});

    return {
      allowed: true,
      used: doc.count,
      limit,
      remaining: Math.max(0, limit - doc.count),
    };
  } catch (err) {
    console.error("Atomic daily quota enforcement error:", err);
    return { allowed: false, used: 0, limit, remaining: 0, code: "QUOTA_UNAVAILABLE" };
  }
}

/**
 * Pure atomic-increment quota evaluator used for deterministic unit & concurrency testing
 * of the exact same check-and-rollback semantics used against MongoDB `$inc`.
 */
export async function evaluateAtomicQuotaWithStore(
  incrementFn: () => Promise<number>,
  decrementFn: () => Promise<void>,
  limit: number
): Promise<AtomicQuotaResult> {
  try {
    const nextCount = await incrementFn();
    if (nextCount > limit) {
      await decrementFn();
      return {
        allowed: false,
        used: limit,
        limit,
        remaining: 0,
        code: "DAILY_LIMIT_REACHED",
      };
    }
    return {
      allowed: true,
      used: nextCount,
      limit,
      remaining: Math.max(0, limit - nextCount),
    };
  } catch {
    return { allowed: false, used: 0, limit, remaining: 0, code: "QUOTA_UNAVAILABLE" };
  }
}
