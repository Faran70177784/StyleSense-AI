# StyleSense AI — API Documentation

All API routes are Next.js App Router Route Handlers (`app/api/**`), validate input with Zod, and return structured `{ error, code }` JSON responses.

## Public Endpoints

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Reports database & optional provider readiness (`200` healthy / `503` degraded). |
| `GET` | `/api/catalogue` | Lists hairstyle and beard catalogue entries with category/filter query params. |
| `POST` | `/api/auth/register` | Creates a `role: "user"` account (fail-closed persistent rate limit). |
| `GET/POST` | `/api/auth/[...nextauth]` | Auth.js v5 session & credentials endpoints (login rate-limited per email, fail-closed). |
| `POST` | `/api/contact` | Validates and stores contact form inquiries in `ContactMessage` (rate-limited). |

## Authenticated User Endpoints (401 unauthenticated; strict `userId` ownership)

| Method | Route | Description |
|---|---|---|
| `GET / PATCH / DELETE` | `/api/profile` | Profile & preferences; `DELETE` cascades all user records + reliable Cloudinary deletion (`200` completed / `202` `pending_retry`). |
| `GET / POST / DELETE` | `/api/consent` | Persists 4-part granular `ConsentRecord` (`v1.1`, `sessionId` verified). `DELETE` withdraws future consent; `?deleteStoredPhotos=true` also deletes stored Cloudinary assets. |
| `POST` | `/api/uploads` | Requires server-persisted `consentId` (`403` if absent/withdrawn); uploads to Cloudinary `type: "authenticated"` ONLY when persisted `storeImageForHistory === true`. |
| `GET` | `/api/images/[kind]/[id]` | Owner-verified private image proxy (`kind`: `session` \| `tryon`); streams short-lived signed Cloudinary bytes with `Cache-Control: private, no-store`. |
| `POST` | `/api/analysis/face` | Verifies active processing consent (`403`), enforces atomic daily analysis quota (`10/day`, `429`/`503`), and computes geometric face-shape estimate. |
| `POST` | `/api/analysis/hair` | Verifies active processing consent (`403`); stores MediaPipe hair-region coverage separately from user-provided traits (unknown traits stay `"unknown"`). |
| `GET / PATCH / DELETE` | `/api/analysis/[id]` | Fetches session (returning private `/api/images/*` paths), saves user corrections, or deletes session + reliable Cloudinary deletion (`200`/`202`). |
| `POST` | `/api/recommendations` | Fail-closed rate-limited (`30/15m`); runs 5-factor weighted ranking (neutral midpoint for unknown traits) + optional text-only Gemini explanations. |
| `POST` | `/api/recommendations/beards` | Fail-closed rate-limited (`30/15m`); ranks coordinated beard styles. |
| `POST` | `/api/tryon` | Validates base64 & decoded image bytes; requires active `externalGenerativePreview` consent (`403`) for experimental FLUX.2 Klein 4B (disabled by default -> `503`); enforces atomic daily try-on quota (`5/day`). |
| `PATCH / DELETE` | `/api/tryon/[id]` | Toggles favourite or deletes try-on job with reliable Cloudinary deletion (`200`/`202`). |
| `GET / POST / DELETE` | `/api/saved` | Manages user favourite styles. |
| `GET` | `/api/history` | Returns user analysis history with private image routes. |
| `GET / POST / DELETE` | `/api/barber-cards` | Manages persistent Barber & Salon Reference Cards. |
| `POST` | `/api/feedback` | Records user accuracy feedback. |

## Administrator Endpoints (401 unauthenticated / 403 non-admin)

| Method | Route | Description |
|---|---|---|
| `GET / POST / DELETE` | `/api/admin/styles` | Catalogue CRUD (`role === "admin"` enforced server-side). |
| `GET` | `/api/admin/messages` | Lists `ContactMessage` and `Feedback` entries (`role === "admin"`). |
