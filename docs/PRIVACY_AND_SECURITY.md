# StyleSense AI — Privacy and Security Architecture

## 1. Authentication & Protected Page Enforcement
- Passwords hashed with `bcryptjs` (salt rounds = 10); plaintext passwords are never stored or logged.
- **Cryptographic Session Verification:** `app/(protected)/layout.tsx` calls `await getCurrentUser()` (Auth.js v5 JWT verification) on every protected page load and redirects to `/login` when unauthenticated or when a fabricated session cookie is presented. `middleware.ts` provides an outer fast-redirect check.
- Login attempts in `lib/auth.ts` are rate-limited (`10` attempts / 15 min per email, fail-closed).
- Every protected API route verifies `getCurrentUser()` and scopes queries to `userId: authUser.id`. Admin routes (`/api/admin/*`) enforce `authUser.role === "admin"` server-side (`401`/`403`).

## 2. Private Photo Storage & Authenticated Delivery
- Personal portraits and saved try-on images are uploaded to Cloudinary using `type: "authenticated"` and `access_mode: "authenticated"` (`lib/cloudinary.ts`).
- Permanent public Cloudinary URLs are **never** stored or returned to the client.
- All private images are delivered exclusively through `GET /api/images/[kind]/[id]`, which verifies the Auth.js session (`401`), verifies MongoDB `userId` ownership (`404`), generates a short-lived signed Cloudinary URL (`180s` TTL) server-side, and streams bytes with `Cache-Control: private, no-store, max-age=0`.

## 3. Server-Enforced 4-Part Granular Consent
- **All optional permissions default to `false`** (`lib/consent.ts` and `app/(protected)/analyze/page.tsx`): `processForAnalysis`, `storeImageForHistory`, `externalGenerativePreview`, and `academicEvaluationUse`.
- `POST /api/consent` persists a versioned (`v1.1`) `ConsentRecord` before upload.
- `POST /api/uploads` requires a valid server-persisted `consentId` owned by the authenticated user (`403` if absent or withdrawn), binds `sessionId` to the `ConsentRecord`, and uploads to Cloudinary **only** if persisted `storeImageForHistory === true`.
- `POST /api/recommendations` and `POST /api/recommendations/beards` call `verifySessionProcessingConsent(consentDoc, authUser.id, sessionId)` before ranking or invoking optional Gemini text explanations, returning **HTTP 403 (`CONSENT_REQUIRED`)** if consent is missing, withdrawn, owned by another user, or bound to a different session.
- `POST /api/tryon` verifies active `externalGenerativePreview` consent for the exact `(userId, sessionId)` before calling any external provider, returning **HTTP 403 (`EXTERNAL_CONSENT_REQUIRED`)** when absent or withdrawn.
- `DELETE /api/consent` withdraws future processing/external-AI consent; passing `?deleteStoredPhotos=true` also deletes previously stored Cloudinary images.

## 4. Reliable Remote Deletion & Lease-Locked Retry Worker
- `deleteCloudinaryImage()` returns explicit `{ ok, publicId, result, error }` (checking both `authenticated` and legacy `upload` delivery types, treating `"ok"` and `"not found"` as idempotent success).
- `lib/deletion-queue.ts` (`deleteRemoteAssetsReliably`) performs one immediate retry and idempotently upserts failures into `PendingDeletion` (`models/PendingDeletion.ts`).
- **Queue-Failure Safety:** If persisting `PendingDeletion` ALSO fails, the error is never swallowed: `remoteDeletionStatus` is `"queue_failed"` and `safeToDeleteLocalReferences` is `false`. All deletion routes (`DELETE /api/analysis/[id]`, `DELETE /api/tryon/[id]`, `DELETE /api/consent?deleteStoredPhotos=true`, `DELETE /api/profile`) abort local MongoDB deletion and return **HTTP 503 (`REMOTE_DELETION_UNTRACKED`)** so recoverable `publicId` references are never silently discarded.
- **Retry Worker (`processPendingDeletions`):** Atomically claims due `status: "pending"` jobs with a 5-minute `lockedUntil` lease (preventing concurrent workers from double-processing), applies exponential backoff (`15m` up to `24h`), marks `"completed"` on success, and marks `"failed"` (`permanentlyFailedAt`) after `maxAttempts` (default `8`).
- **Scheduling:** Trigger via `POST /api/internal/process-deletions` (`Authorization: Bearer <CRON_SECRET>` or admin session) from Vercel Cron / GitHub Actions / external scheduler, or run `npm run worker:deletions`. Note: Vercel Hobby cron jobs are limited to daily frequency; use an external scheduler or Vercel Pro for sub-daily intervals.

## 5. Atomic Quotas & Fail-Closed Rate Limiting
- `consumeAtomicDailyQuota()` (`lib/rate-limit.ts`) enforces three distinct daily quotas atomically via MongoDB `$inc` (with rollback on overflow):
  - **Analyses:** `10/day` (`DAILY_ANALYSIS_LIMIT`)
  - **Saved Hair-Colour Previews:** `15/day` (`DAILY_COLOR_PREVIEW_SAVE_LIMIT`, configurable via env; protects Cloudinary free-tier uploads without consuming generative AI quota; local browser previewing remains unlimited)
  - **Experimental Generative Try-Ons:** `5/day` (`DAILY_TRYON_LIMIT`)
- Security-sensitive and expensive endpoints (`login`, `register`, `contact`, `analysis/face`, `recommendations`, `recommendations/beards`, `tryon`) fail closed (`503`) if quota/rate-limit enforcement cannot run.
