# Phase 7 — Production Deployment Guide (GitHub + Vercel)

> **Reference:** Canonical operational deployment details are maintained in [docs/DEPLOYMENT_GUIDE.md](../DEPLOYMENT_GUIDE.md).  
> **Zero-Budget & Security Rule:** Designed for zero-budget academic development using available free tiers and open-source technologies, subject to their usage limits, service terms, and availability. Never deploy with dummy credentials, never commit `.env.local`, and never activate paid services without explicit approval.

---

## 1. Pre-Deployment Production Hardening (Completed in Codebase)

The following production settings are implemented and verified in `next build`:

- **Auth.js v5 Production Trust (`lib/auth.ts`):** `trustHost: true` enabled so Auth.js accepts Vercel `.vercel.app` and preview URLs without callback mismatch errors, paired with server-side `ProtectedLayout` session verification.
- **Serverless DB Connection Caching (`lib/db.ts`):** Uses `global._mongooseCache` with `readyState === 1` checks, `bufferCommands: false`, `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, and `dbName: "stylesense"`.
- **AI Serverless Runtime & Privacy Boundaries:** Browser-side MediaPipe handles 478 landmarks and hair-region segmentation; Gemini API is strictly **optional and text-only** (never sent customer photos); `ENABLE_EXPERIMENTAL_FLUX2_TRYON=false` keeps experimental FLUX.2 disabled by default.
- **HTTP Security Headers (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Liveness & Readiness Checks:** `GET /api/health/live` (DB-free) and `GET /api/health` (requires `AUTH_SECRET` + MongoDB; optional Cloudinary disabled does not degrade readiness).
- **Upload, Quotas & Deletion Retry Cron:** 4 MB upload cap + client-side `<= 1280 px` EXIF-stripping resize + magic-byte & `>= 256×256` checks; atomic MongoDB daily quotas (`10/day` analysis, `15/day` saved colour previews, `5/day` experimental FLUX try-ons); `vercel.json` `0 3 * * *` cron on `GET /api/internal/process-deletions` protected by `CRON_SECRET`.

---

## 2. Connect GitHub & Deploy to Vercel

### Step 1 — Push to GitHub
```powershell
cd <path-to-repo>/StyleSense-AI
git config user.name "Your Name"
git config user.email "your-github-email@example.com"
git status
git push -u origin main
```

### Step 2 — Import & Deploy on Vercel (Hobby Free Plan — Non-Commercial Academic)
1. Sign in at `https://vercel.com` with your GitHub account and opt out of AI/telemetry training in Account Privacy Settings.
2. Click **Add New → Project** and import your `StyleSense-AI` repository.
3. Vercel automatically detects **Next.js**. Keep Build Command (`next build`) and Output Directory defaults unchanged.
4. Configure Environment Variables using the Required / Optional table in [docs/DEPLOYMENT_GUIDE.md](../DEPLOYMENT_GUIDE.md).
5. Click **Deploy** and wait for the production `.vercel.app` URL.
6. Set `AUTH_URL` to your exact live `https://<your-app>.vercel.app` URL and trigger a **Redeploy** so Auth.js uses the production origin.

---

## 3. Post-Deployment Verification Checklist

Execute on the live `.vercel.app` URL using synthetic/consented academic test accounts only:

- [ ] **Liveness & Readiness:** `GET /api/health/live` -> `200 alive`; `GET /api/health` -> `200 ok`.
- [ ] **Landing & Catalogue:** Visit `/` and `/catalogue/hairstyles` -> verify 27 curated styles load from MongoDB Atlas (`npm run seed:styles`).
- [ ] **Registration & Login:** Register a test account, log out, log back in, and verify `/dashboard` loads (`200`), while unauthenticated requests redirect (`307 -> /login`).
- [ ] **Consent & Ephemeral Analysis:** Confirm all consent boxes start unchecked; test ephemeral analysis (no cloud storage) -> honest unknown hair/beard traits -> 5-factor recommendations (`201`) -> consent withdrawal (`DELETE /api/consent`) -> subsequent recommendation rejected (`403`).
- [ ] **Cron & Security Checks:** Verify `GET /api/internal/process-deletions` rejects missing/wrong tokens (`401`), User B gets `404` on User A records, and Vercel Function Logs contain zero leaked secrets.
