# StyleSense AI — Security & Dependency Review

**Last Audited:** December 16, 2026 (Windows development environment, Node `v26.13.1`, npm `11.20.0`)

## 1. Security Remediations (Verified)

| Area | Fix Implemented | Verification |
|---|---|---|
| Cloudinary Privacy | Switched uploads to `type: "authenticated"`; removed permanent public URL exposure; added owner-verified proxy `GET /api/images/[kind]/[id]` streaming short-lived signed URLs (`180s` TTL) with `Cache-Control: private, no-store` | `test:security` + `test:smoke` (`401` unauth) |
| Granular Consent | Storage, external generative AI, and academic consent all default to `false`; `POST /api/uploads` requires server-persisted `consentId` (`403`); `POST /api/recommendations` and `POST /api/recommendations/beards` enforce exact `(userId, sessionId)` processing consent (`403`); `POST /api/tryon` enforces active `externalGenerativePreview` consent (`403`) | `test:security` Checks [1]–[3] |
| Reliable Deletion & Vercel Cron Worker | `deleteCloudinaryImage` returns explicit `{ ok, error }`; `lib/deletion-queue.ts` retries once, idempotently upserts `PendingDeletion`, aborts local DB deletion with HTTP `503` if queue persistence fails (`queue_failed`), and provides lease-locked `processPendingDeletions()` worker; `GET /api/internal/process-deletions` + `vercel.json` (`0 3 * * *`) verify `Authorization: Bearer <CRON_SECRET>` using `crypto.timingSafeEqual` | `test:security` Checks [5], [6], [9] + `test:smoke` |
| Atomic Quotas & Fail-Closed Rate Limiting | `consumeAtomicDailyQuota` uses atomic MongoDB `$inc` with overflow rollback across 3 separate quotas (`10/day` analysis, `15/day` saved hair-colour previews, `5/day` experimental AI try-ons); login (`lib/auth.ts`), register, contact, face analysis, recommendations, and try-on fail closed (`503`) | `test:security` Check [4] |
| Cryptographic Page Protection | `app/(protected)/layout.tsx` calls `await getCurrentUser()` and redirects to `/login` for unauthenticated or fabricated session cookies | `test:smoke` (3 fabricated cookie tests -> `307 /login`) |
| Health Readiness Isolation | `/api/health/live` & `/api/health?probe=live` provide DB-free liveness (`200`); `/api/health` checks `AUTH_SECRET` + MongoDB only (`optional` Cloudinary disabled no longer degrades readiness) | `test:security` Check [10] + `test:smoke` |
| Deprecated AI Provider Removal | `@cf/runwayml/stable-diffusion-v1-5-inpainting` completely removed; experimental `CloudflareFlux2Klein4BProvider` disabled by default (`ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`) | `test:qa` + `test:security` |

---

## 2. Dependency Risk Report (`npm audit` & `esbuild` Check)

Command executed: `npm audit --json` and `npm ls esbuild`.
Total advisories: **5** (`2 critical`, `2 high`, `1 moderate`). **Zero minor/patch updates exist** (`npm audit fix --force` was NOT executed per policy).

| Package | Direct vs Transitive | Scope (Runtime vs Dev) | Severity | Upstream Fix | Risk Decision & Mitigation |
|---|---|---|---|---|---|
| `mongoose` (`8.15.0`) | Direct | **Runtime** | Critical | `mongoose@9.13.6` (`isSemVerMajor: true`) | Deferred to preserve Mongoose 8 schema compatibility. Mitigated by strict Zod validation on all query/body parameters and never passing raw user objects into Mongoose filters. |
| `mongodb` (via `mongoose`) | Transitive (`mongoose`) | **Runtime** | Critical | `mongoose@9.13.6` (`isSemVerMajor: true`) | Transitive under Mongoose 8; mitigated identically via bounded Zod schemas and parameterized queries. |
| `next` (`15.3.2` / `15.5.29`) | Direct | **Runtime** | Moderate | `next@16.5.2` (`isSemVerMajor: true`) | Deferred to preserve Next.js 15 / Auth.js v5 beta stability (`next-auth@5.0.0-beta.28`). |
| `postcss` (via `next`) | Transitive (`next`) | **Build / Dev** | High | `next@16.5.2` (`isSemVerMajor: true`) | Build-time CSS compiler only; never parses untrusted user CSS in production runtime. |
| `zod` (`3.25.0`) | Direct | **Runtime** | High | `zod@4.6.7` (`isSemVerMajor: true`) | Deferred to avoid Zod v4 breaking schema API changes; mitigated by `.max()` bounds on all strings, arrays, and base64 payloads. |

### `esbuild` Install-Script Warning Investigation
- `npm ls esbuild` confirms `esbuild@0.28.2` is installed **solely as a transitive dependency of `tsx@4.23.15`** (in `devDependencies` for TypeScript CLI scripts like `scripts/seed-styles.ts` and test scripts).
- `esbuild` is **not** a production runtime dependency and is excluded from production-only installs (`npm ci --omit=dev`). Its postinstall script only selects/verifies the platform-specific `esbuild` binary.

**Commercial Upgrade Requirement:** Schedule a dedicated SemVer-major upgrade (`next@16`, `mongoose@9`, `zod@4`) with full regression testing before any commercial launch.
