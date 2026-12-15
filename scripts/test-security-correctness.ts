import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import {
  DEFAULT_CONSENT_FLAGS,
  hasActiveProcessingConsent,
  hasActiveStorageConsent,
  hasActiveExternalTryOnConsent,
  verifySessionProcessingConsent,
} from "../lib/consent";
import {
  deleteRemoteAssetsReliably,
  processPendingDeletions,
  computeRetryBackoffMs,
  type PendingDeletionStore,
} from "../lib/deletion-queue";
import {
  evaluateAtomicQuotaWithStore,
  DAILY_COLOR_PREVIEW_SAVE_LIMIT,
  DAILY_TRYON_LIMIT,
} from "../lib/rate-limit";
import { verifyCronBearerToken } from "../lib/cron-auth";
import { evaluateHealthReadiness } from "../lib/health";
import { canAccessPrivateImage } from "../lib/cloudinary";
import { buildHonestHairProfile } from "../lib/hair-profile";
import {
  decodeAndValidateBase64Image,
  LoginSchema,
  RegisterSchema,
} from "../lib/validators";
import { rankStylesForProfile } from "../lib/recommender";
import { estimateFaceShape } from "../lib/face-shape";
import { SEED_STYLES } from "../lib/style-catalogue-data";
import { ConsentRecord } from "../models/ConsentRecord";

interface MockPendingRow {
  id: string;
  publicId: string;
  attempts: number;
  maxAttempts: number;
  status: "pending" | "completed" | "failed";
  nextRetryAt: Date;
  lockedUntil: Date | null;
  lastError: string;
  completedAt?: Date;
  permanentlyFailedAt?: Date;
}

function createSharedMockPendingStore(rows: MockPendingRow[]): PendingDeletionStore {
  return {
    async claimNext(now: Date, leaseUntil: Date) {
      const eligible = rows.find(
        (r) =>
          r.status === "pending" &&
          r.nextRetryAt.getTime() <= now.getTime() &&
          (!r.lockedUntil || r.lockedUntil.getTime() <= now.getTime())
      );
      if (!eligible) return null;
      // Atomic synchronous lease claim before returning Promise
      eligible.lockedUntil = leaseUntil;
      return {
        id: eligible.id,
        publicId: eligible.publicId,
        attempts: eligible.attempts,
        maxAttempts: eligible.maxAttempts,
      };
    },
    async markCompleted(id: string, completedAt: Date) {
      const row = rows.find((r) => r.id === id);
      if (row) {
        row.status = "completed";
        row.completedAt = completedAt;
        row.lockedUntil = null;
      }
    },
    async markRetryOrFailed(id, update) {
      const row = rows.find((r) => r.id === id);
      if (row) {
        row.attempts = update.attempts;
        row.status = update.status;
        row.lastError = update.lastError;
        row.nextRetryAt = update.nextRetryAt;
        row.lockedUntil = null;
        row.permanentlyFailedAt = update.permanentlyFailedAt;
      }
    },
  };
}

async function run() {
  console.log("=== UNIT & RUNTIME SECURITY/RELIABILITY VERIFICATION SUITE ===");

  // 1. Consent defaults
  assert.equal(DEFAULT_CONSENT_FLAGS.storeImageForHistory, false);
  assert.equal(DEFAULT_CONSENT_FLAGS.externalGenerativePreview, false);
  assert.equal(DEFAULT_CONSENT_FLAGS.academicEvaluationUse, false);
  console.log("  PASS [1] Storage, external AI, and academic consent all default to false");

  // 2. Processing, storage, and external generative AI consent gates
  assert.equal(hasActiveProcessingConsent(null), false);
  assert.equal(
    hasActiveStorageConsent({
      processForAnalysis: true,
      storeImageForHistory: false,
      externalGenerativePreview: false,
      academicEvaluationUse: false,
    }),
    false
  );
  assert.equal(
    hasActiveExternalTryOnConsent({
      processForAnalysis: true,
      storeImageForHistory: true,
      externalGenerativePreview: false,
      academicEvaluationUse: false,
    }),
    false
  );
  assert.equal(
    hasActiveExternalTryOnConsent({
      processForAnalysis: true,
      storeImageForHistory: true,
      externalGenerativePreview: true,
      academicEvaluationUse: false,
      withdrawnAt: new Date(),
    }),
    false
  );
  console.log("  PASS [2] Processing, storage, and external try-on consent gates reject missing/withdrawn consent");

  // 3. Recommendation consent enforcement (exact user + exact session + active processForAnalysis)
  assert.equal(verifySessionProcessingConsent(null, "user-A", "sess-1"), false);
  assert.equal(
    verifySessionProcessingConsent(
      {
        userId: "user-A",
        sessionId: "sess-1",
        processForAnalysis: true,
        storeImageForHistory: false,
        externalGenerativePreview: false,
        academicEvaluationUse: false,
        withdrawnAt: new Date(),
      },
      "user-A",
      "sess-1"
    ),
    false
  );
  assert.equal(
    verifySessionProcessingConsent(
      {
        userId: "user-B",
        sessionId: "sess-1",
        processForAnalysis: true,
        storeImageForHistory: false,
        externalGenerativePreview: false,
        academicEvaluationUse: false,
      },
      "user-A",
      "sess-1"
    ),
    false
  );
  assert.equal(
    verifySessionProcessingConsent(
      {
        userId: "user-A",
        sessionId: "sess-2",
        processForAnalysis: true,
        storeImageForHistory: false,
        externalGenerativePreview: false,
        academicEvaluationUse: false,
      },
      "user-A",
      "sess-1"
    ),
    false
  );
  assert.equal(
    verifySessionProcessingConsent(
      {
        userId: "user-A",
        sessionId: "sess-1",
        processForAnalysis: true,
        storeImageForHistory: false,
        externalGenerativePreview: false,
        academicEvaluationUse: false,
      },
      "user-A",
      "sess-1"
    ),
    true
  );
  assert.ok(ConsentRecord.schema.path("sessionId"));
  console.log(
    "  PASS [3] Recommendation consent rejects missing, withdrawn, wrong-user, and wrong-session records; allows exact active match"
  );

  // 4. Separate daily quota for saved hair-colour previews vs experimental AI try-on + concurrency
  const sharedCounters = new Map<string, number>();
  async function atomicInc(key: string) {
    const next = (sharedCounters.get(key) ?? 0) + 1;
    sharedCounters.set(key, next);
    return next;
  }
  async function atomicDec(key: string) {
    sharedCounters.set(key, Math.max(0, (sharedCounters.get(key) ?? 1) - 1));
  }

  const colorKey = "quota:color_preview:u1:2026-12-14";
  const tryOnKey = "quota:tryon:u1:2026-12-14";
  const colorResults = await Promise.all(
    Array.from({ length: DAILY_COLOR_PREVIEW_SAVE_LIMIT + 10 }, () =>
      evaluateAtomicQuotaWithStore(
        () => atomicInc(colorKey),
        () => atomicDec(colorKey),
        DAILY_COLOR_PREVIEW_SAVE_LIMIT
      )
    )
  );
  assert.equal(colorResults.filter((r) => r.allowed).length, DAILY_COLOR_PREVIEW_SAVE_LIMIT);
  assert.equal(
    colorResults.filter((r) => !r.allowed && r.code === "DAILY_LIMIT_REACHED").length,
    10
  );
  assert.equal(sharedCounters.get(tryOnKey) ?? 0, 0, "Color preview quota must NOT consume try-on quota");

  // Fail-closed quota store error -> QUOTA_UNAVAILABLE (HTTP 503)
  const quotaErr = await evaluateAtomicQuotaWithStore(
    async () => {
      throw new Error("MongoDB unreachable");
    },
    async () => { },
    DAILY_TRYON_LIMIT
  );
  assert.equal(quotaErr.allowed, false);
  assert.equal(quotaErr.code, "QUOTA_UNAVAILABLE");
  console.log(
    `  PASS [4] Saved colour preview quota (${DAILY_COLOR_PREVIEW_SAVE_LIMIT}/day) enforces concurrency separately from AI try-on quota and fails closed (503)`
  );

  // 5. PendingDeletion queue-persistence failure MUST NOT claim queued or allow local record deletion
  const queueFail = await deleteRemoteAssetsReliably(
    ["stylesense/u1/selfies/orphan-risk"],
    "account_delete",
    {
      persistPending: true,
      deleteFn: async (pid) => ({ ok: false, publicId: pid, error: "Cloudinary 503" }),
      enqueueFn: async () => {
        throw new Error("MongoDB write failed");
      },
    }
  );
  assert.equal(queueFail.remoteDeletionStatus, "queue_failed");
  assert.equal(queueFail.safeToDeleteLocalReferences, false);
  assert.deepEqual(queueFail.untrackedFailedPublicIds, ["stylesense/u1/selfies/orphan-risk"]);
  console.log(
    "  PASS [5] PendingDeletion persistence failure returns queue_failed and blocks destructive local DB deletion"
  );

  // 6. Retry worker: success, idempotent "not found", backoff reschedule, permanent failure, AND concurrent lease lock
  const now = new Date("2026-12-14T00:00:00Z");
  const rows: MockPendingRow[] = [
    {
      id: "job-ok",
      publicId: "stylesense/u1/selfies/ok",
      attempts: 2,
      maxAttempts: 8,
      status: "pending",
      nextRetryAt: new Date(now.getTime() - 1000),
      lockedUntil: null,
      lastError: "temp",
    },
    {
      id: "job-idempotent",
      publicId: "stylesense/u1/selfies/already-gone",
      attempts: 2,
      maxAttempts: 8,
      status: "pending",
      nextRetryAt: new Date(now.getTime() - 1000),
      lockedUntil: null,
      lastError: "temp",
    },
    {
      id: "job-retry",
      publicId: "stylesense/u1/selfies/flaky",
      attempts: 2,
      maxAttempts: 8,
      status: "pending",
      nextRetryAt: new Date(now.getTime() - 1000),
      lockedUntil: null,
      lastError: "temp",
    },
    {
      id: "job-exhaust",
      publicId: "stylesense/u1/selfies/dead",
      attempts: 7,
      maxAttempts: 8,
      status: "pending",
      nextRetryAt: new Date(now.getTime() - 1000),
      lockedUntil: null,
      lastError: "temp",
    },
  ];
  const store = createSharedMockPendingStore(rows);
  const processedCalls: string[] = [];

  const sharedDeleteFn = async (pid: string) => {
    processedCalls.push(pid);
    if (pid.endsWith("/ok")) return { ok: true, publicId: pid, result: "ok" };
    if (pid.endsWith("/already-gone")) return { ok: true, publicId: pid, result: "not found" };
    return { ok: false, publicId: pid, error: "Upstream 502" };
  };

  const [w1, w2] = await Promise.all([
    processPendingDeletions({
      batchSize: 10,
      now,
      store,
      deleteFn: sharedDeleteFn,
    }),
    processPendingDeletions({
      batchSize: 10,
      now,
      store,
      deleteFn: sharedDeleteFn,
    }),
  ]);

  assert.equal(w1.claimed + w2.claimed, 4, "Each pending job must be claimed exactly once across concurrent workers");
  assert.equal(processedCalls.length, 4, "Zero duplicate remote deletion calls across concurrent workers");
  assert.equal(rows.find((r) => r.id === "job-ok")?.status, "completed");
  assert.equal(rows.find((r) => r.id === "job-idempotent")?.status, "completed");
  const retryRow = rows.find((r) => r.id === "job-retry")!;
  assert.equal(retryRow.status, "pending");
  assert.equal(retryRow.attempts, 3);
  assert.equal(retryRow.nextRetryAt.getTime(), now.getTime() + computeRetryBackoffMs(3));
  const deadRow = rows.find((r) => r.id === "job-exhaust")!;
  assert.equal(deadRow.status, "failed");
  assert.ok(deadRow.permanentlyFailedAt);
  console.log(
    "  PASS [6] Retry worker verified: success, idempotent not-found, backoff reschedule, permanent failure, and concurrent lease lock"
  );

  // 7. Cross-user private image ownership rejection
  assert.equal(canAccessPrivateImage("user-A", "user-A"), true);
  assert.equal(canAccessPrivateImage("user-A", "user-B"), false);
  assert.equal(canAccessPrivateImage("user-A", null), false);
  console.log("  PASS [7] Cross-user private image ownership check rejects non-owners");

  // 8. Honest hair/beard analysis + neutral unknown recommender scoring + invalid image rejection + BUG-04
  const highCoverage = buildHonestHairProfile({
    segmentationCoverage: 0.42,
    userPrefs: { beardPreference: "full" },
  });
  assert.equal(highCoverage.aiEstimates.hairLength, "unknown");
  assert.equal(highCoverage.aiEstimates.hairTexture, "unknown");
  assert.equal(highCoverage.cvObservations.beardDetectedByVision, false);
  assert.equal(highCoverage.aiEstimates.beardPresence, "unknown");

  const menStyles = SEED_STYLES.filter((s) => s.category === "men_hair").map((s) => ({ ...s, _id: s.slug }));
  const ranked = rankStylesForProfile(
    menStyles as unknown as Parameters<typeof rankStylesForProfile>[0],
    {
      faceShape: "oval",
      hairTexture: "unknown",
      hairLength: "unknown",
      hairDensity: "unknown",
      maintenanceLevel: "medium",
      styleVibe: "modern",
    }
  );
  assert.equal(ranked[0].scoreBreakdown.hairTexture, 15);
  assert.equal(decodeAndValidateBase64Image("not@@@valid!!!").ok, false);

  const borderline = estimateFaceShape(
    { lengthToWidth: 1.38, foreheadToJaw: 1.03, cheekboneToJaw: 1.06, chinAngleDeg: 129 },
    { yawDeg: 4, pitchDeg: 2, brightnessScore: 0.5 }
  );
  assert.ok(borderline.analysisQuality < 0.8);
  console.log("  PASS [8] Hair/beard honesty, neutral unknown scoring, image validation, and BUG-04 cap verified");

  // 9. Cron Bearer authentication (timingSafeEqual, 401/503, never leaks secret)
  const testToken = "cron-ephemeral-verification-token";
  assert.deepEqual(verifyCronBearerToken(undefined, ""), {
    ok: false,
    status: 503,
    code: "CRON_NOT_CONFIGURED",
  });
  assert.deepEqual(verifyCronBearerToken(undefined, testToken), {
    ok: false,
    status: 401,
    code: "UNAUTHORIZED",
  });
  assert.deepEqual(verifyCronBearerToken("Bearer wrong-secret", testToken), {
    ok: false,
    status: 401,
    code: "UNAUTHORIZED",
  });
  assert.deepEqual(verifyCronBearerToken(`Bearer ${testToken}`, testToken), {
    ok: true,
  });
  console.log("  PASS [9] Cron Bearer auth rejects missing/invalid secrets (401/503) and accepts exact Bearer match");

  // 10. Health readiness evaluation (optional Cloudinary/Gemini/FLUX disabled MUST NOT mark core degraded)
  const readyWithoutOptional = evaluateHealthReadiness({
    authSecret: true,
    databaseConnected: true,
    cloudinaryConfigured: false,
    geminiConfigured: false,
    tryOnProviderConfigured: false,
    cronConfigured: false,
  });
  assert.deepEqual(readyWithoutOptional, { status: "ok", httpStatus: 200 });
  const degradedWithoutDb = evaluateHealthReadiness({
    authSecret: true,
    databaseConnected: false,
    cloudinaryConfigured: true,
    geminiConfigured: true,
    tryOnProviderConfigured: false,
    cronConfigured: true,
  });
  assert.deepEqual(degradedWithoutDb, { status: "degraded", httpStatus: 503 });
  console.log("  PASS [10] Health readiness requires AUTH_SECRET + MongoDB; optional Cloudinary disabled stays 200 ok");

  // 11. Authentication credential validation & bcryptjs password hashing
  assert.equal(LoginSchema.safeParse({ email: "bad", password: "" }).success, false);
  assert.equal(RegisterSchema.safeParse({ name: "Ali", email: "ali@example.com", password: "short" }).success, false);
  const hash = await bcrypt.hash("StrongPass!123", 10);
  assert.notEqual(hash, "StrongPass!123");
  assert.equal(await bcrypt.compare("StrongPass!123", hash), true);
  assert.equal(await bcrypt.compare("WrongPass!123", hash), false);
  console.log("  PASS [11] Zod auth schemas reject invalid inputs and bcryptjs verifies hashes without plaintext");

  console.log("\nAll runtime security & reliability tests passed!");
}

run().catch((err) => {
  console.error("Verification Suite Failed:", err);
  process.exit(1);
});
