# StyleSense AI — Vercel Deployment & Operations Guide

## 1. Hosting Terms & Pre-Deployment Privacy Checks

Before deploying to **Vercel Hobby** (for non-commercial academic evaluation):
1. **Non-Commercial Restriction:** Vercel Hobby is strictly for personal/non-commercial projects. Commercial launch requires upgrading to Vercel Pro or migrating to a commercial host.
2. **AI Model Training Opt-Out:** Review Vercel Account Settings -> Privacy and disable telemetry/AI model training before sending any test data.
3. **Serverless Request Body Limit:** Vercel Hobby enforces a **4.5 MB** request body cap. StyleSense AI enforces a **4 MB** upload cap (`MAX_UPLOAD_BYTES`) and resizes portraits client-side (`<= 1280px`) while stripping EXIF/GPS metadata.
4. **Test Photography Rule:** Never test public/staging deployments with unconsented customer photographs; use synthetic or explicitly consented academic test portraits only.

---

## 2. Complete Environment Variables Reference

Configure these in `.env.local` for local development and in **Vercel Project Settings -> Environment Variables** before deploying. **Never prefix any secret with `NEXT_PUBLIC_`.**

| Variable | Category | Purpose & Notes |
|---|---|---|
| `MONGODB_URI` | **Required (DB/Auth)** | MongoDB Atlas M0 connection string. Cached across serverless invocations via `lib/db.ts`. |
| `AUTH_SECRET` | **Required (Auth)** | Random 32-byte Auth.js v5 JWT encryption key (`openssl rand -base64 32`). |
| `AUTH_URL` | **Required (Auth)** | Canonical app URL (`http://localhost:3000` locally; `https://<app>.vercel.app` on Vercel). |
| `AUTH_TRUST_HOST` | **Required (Auth)** | Set `true` for Auth.js behind Vercel reverse proxy headers. |
| `CRON_SECRET` | **Required for Cron** | Bearer token verified by `GET`/`POST /api/internal/process-deletions` (`timingSafeEqual`). Vercel automatically sends `Authorization: Bearer $CRON_SECRET` on scheduled runs when set. |
| `CLOUDINARY_CLOUD_NAME` | **Optional (Storage)** | Cloudinary cloud name. Only used if user explicitly opts into image storage (`storeImageForHistory === true`). |
| `CLOUDINARY_API_KEY` | **Optional (Storage)** | Cloudinary API key (`type: "authenticated"` private storage). |
| `CLOUDINARY_API_SECRET` | **Optional (Storage)** | Cloudinary API secret (server-only). |
| `GEMINI_API_KEY` | **Optional (Feature: Text AI)** | Google Gemini API key for **text-only** grounded style explanations. **User photos are NEVER sent to Gemini.** Falls back cleanly to deterministic explanations if unset. |
| `GEMINI_MODEL` | **Optional (Feature: Text AI)** | Defaults to `gemini-2.0-flash`. |
| `ENABLE_EXPERIMENTAL_FLUX2_TRYON` | **Optional (Feature: FLUX.2)** | Must remain `false` by default. Set `true` only if benchmarking Cloudflare FLUX.2 Klein 4B. |
| `CLOUDFLARE_ACCOUNT_ID` | **Optional (Feature: FLUX.2)** | Required only when `ENABLE_EXPERIMENTAL_FLUX2_TRYON=true`. |
| `CLOUDFLARE_API_TOKEN` | **Optional (Feature: FLUX.2)** | Required only when `ENABLE_EXPERIMENTAL_FLUX2_TRYON=true`. |
| `DAILY_COLOR_PREVIEW_SAVE_LIMIT` | **Optional (Quota)** | Daily limit for saving browser colour previews to Cloudinary (defaults to `15`). |

---

## 3. External Service Setup

### A. MongoDB Atlas (M0 Free Tier)
1. Create a free M0 cluster on MongoDB Atlas and create a database user with read/write privileges on your database.
2. In **Network Access**, allow Vercel serverless egress (`0.0.0.0/0` with strong credentials, or Vercel static/private IPs on Pro/Enterprise).
3. Copy the SRV connection string into `MONGODB_URI` (use a dedicated test/staging database, never delete production data).
4. Seed the 27-style catalogue:
   ```powershell
   npx tsx scripts/seed-styles.ts
   ```

### B. Cloudinary (Optional Private Image Storage)
1. Create a free Cloudinary account if you want users to opt into saving portraits/previews for History.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` on the server.
3. All uploads use `type: "authenticated"` and are served exclusively through `GET /api/images/[kind]/[id]` after Auth.js session and MongoDB `userId` verification. If Cloudinary variables are omitted, core analysis, recommendations, local browser colour previews, and Barber Reference Cards continue working in ephemeral mode.

### C. Google Gemini API (Optional Text Explanations)
1. Optionally create a Gemini API key in Google AI Studio and set `GEMINI_API_KEY`.
2. StyleSense AI sends only non-identifying structured attributes (face-shape category, hair texture, ranked style slugs)—never photographs—and validates output with Zod.

---

## 4. Vercel Cron Deletion Worker (`vercel.json`)

StyleSense AI includes `vercel.json` configured for **Vercel Hobby** once-daily execution:

```json
{
  "crons": [
    {
      "path": "/api/internal/process-deletions",
      "schedule": "0 3 * * *"
    }
  ]
}
```

Operational rules to note:
- **Production Only:** Vercel Cron invokes `GET /api/internal/process-deletions` automatically on **production deployments only** (not preview branches or local dev).
- **Hobby Frequency & Timing Variance:** Vercel Hobby restricts cron schedules to **once per day** (`0 3 * * *` UTC). Actual execution time can vary within the scheduled hour (`03:00–03:59 UTC`) on Hobby.
- **Authorization:** Set `CRON_SECRET` in Vercel Environment Variables. Vercel sends `Authorization: Bearer <CRON_SECRET>`; missing or invalid tokens return `401` or `503`.
- **Manual / Local CLI Testing:** Separate from production cron—run `npm run worker:deletions` locally or call `POST /api/internal/process-deletions` as an authenticated server `admin` (or with `Authorization: Bearer <CRON_SECRET>`).

---

## 5. Health Check Endpoints

- **Liveness (`GET /api/health/live` or `GET /api/health?probe=live`):** Returns `200 { status: "alive", probe: "liveness" }` immediately without requiring MongoDB or Cloudinary.
- **Readiness (`GET /api/health`):** Returns `200 { status: "ok" }` when `AUTH_SECRET` is configured and MongoDB connects cleanly (`503 { status: "degraded" }` otherwise). Intentionally disabled optional services (Cloudinary, Gemini, experimental FLUX, Cron) appear under `optional` and **do not** fail readiness. Never exposes connection strings or secrets.

---

## 6. GitHub Preparation, Deployment & Post-Deployment Smoke Checks

1. **Verify clean Git hygiene (do NOT commit secrets or build artifacts):**
   - Confirm `.env.local`, `.next/`, and `node_modules/` are ignored via `.gitignore`.
   - Confirm `git status` shows no secrets before pushing to GitHub.
2. **Import into Vercel:**
   - Connect the GitHub repository in Vercel, configure all required environment variables from Section 2, keep `ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`, and deploy.
3. **Post-Deployment Smoke Testing:**
   - `GET https://<your-app>.vercel.app/api/health/live` -> `200 alive`
   - `GET https://<your-app>.vercel.app/api/health` -> `200 ok` (after seeding MongoDB)
   - Verify unauthenticated access to `/dashboard`, `/analyze`, `/admin` redirects to `/login`
   - Verify `GET /api/internal/process-deletions` without Bearer token returns `401`
   - Register a test user, complete onboarding, run a consented synthetic portrait analysis, confirm Barber Reference Card copy/print, test History deletion, and test Account Deletion.
