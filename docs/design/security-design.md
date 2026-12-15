# Phase 3 — Security & Privacy Design

> **Privacy Principle:** User-uploaded photographs are personal biometric-adjacent data. StyleSense AI applies defense-in-depth across authentication, authorization, file handling, AI safety, rate limiting, and full user data deletion.

---

## 1. Authentication & Session Security
- **Framework:** **Auth.js (NextAuth v5)** with Credentials provider (email + password).
- **Password Hashing:** `bcryptjs` with salt rounds **≥ 10** (never plain-text, never logged, `passwordHash` excluded from queries via `select: false`).
- **Session Storage:** Signed, encrypted **HTTP-only, `SameSite=Lax`, `Secure` (production)** JWT session cookies managed by Auth.js using a high-entropy `AUTH_SECRET` (≥ 32 random bytes).
- **Protected Routes:** Next.js middleware redirects unauthenticated visitors from `/(protected)/**` to `/login`; every protected API route calls `getCurrentUser()` server-side and returns `401` if unauthenticated.
- **Generic Login Errors:** Login failure always returns *"Invalid email or password"* to prevent account-enumeration attacks.

---

## 2. Authorization & IDOR Prevention
- **Strict Per-User Scoping:** Every database read, update, and delete on private collections (`user_preferences`, `analysis_sessions`, `face_analyses`, `hair_analyses`, `recommendations`, `tryon_jobs`, `saved_styles`, `feedback`) includes `userId: session.user.id` in the MongoDB filter:
  ```ts
  const sessionDoc = await AnalysisSession.findOne({ _id: id, userId: user.id });
  if (!sessionDoc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  ```
- Returning `404` (rather than `403`) ensures User B cannot even verify whether an arbitrary `ObjectId` belonging to User A exists.
- **ObjectId Validation:** Every `:id` URL parameter is validated with `mongoose.Types.ObjectId.isValid(id)` before querying.

---

## 3. Image Access Control & File Validation
- **Client + Server Validation:**
  - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp` only.
  - Maximum upload size: **5 MB** raw (compressed client-side to `≤ 1280 px` before upload).
  - Server verifies **magic-byte file headers** (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF...WEBP`) so renamed `.exe`/`.svg`/`.html`/`.pdf` files are rejected before touching Cloudinary or AI APIs.
- **Cloud Storage Hygiene:**
  - Uploaded images are stored in **Cloudinary** under user-scoped folders (`stylesense/<userId>/`) with randomized unguessable `public_id`s—never written to Vercel's ephemeral disk and never executed.
  - Only the HTTPS URL and `public_id` are stored in MongoDB.

---

## 4. Rate Limiting & Quota Protection
- **Auth Endpoints:** IP-based sliding-window limit on `/api/auth/register` (5 req / 15 min) and `/api/auth/callback/credentials` (10 req / 15 min) to mitigate brute-force and spam signups.
- **AI Endpoints (Per-User Daily Quota stored in MongoDB `users.dailyQuota`):**
  - Hair/Beard Analysis + Recommendations: **10 requests / user / day** (resets UTC midnight).
  - Generative Virtual Try-On (Cloudflare Workers AI): **5 requests / user / day**.
  - Quota is checked **before** invoking any external AI API; exceeding it returns HTTP `429` with a clear message and reset time.

---

## 5. Environment Variables & Secrets Management
- **Strict Rule:** Zero secrets in source code, Git history, or `NEXT_PUBLIC_*` variables.
- **Committed `.env.example` (variable names only):**
  ```env
  # Database
  MONGODB_URI=

  # Authentication (Auth.js v5)
  AUTH_SECRET=
  AUTH_URL=

  # Image Storage (Cloudinary)
  CLOUDINARY_CLOUD_NAME=
  CLOUDINARY_API_KEY=
  CLOUDINARY_API_SECRET=

  # AI Providers (Server-Only)
  GEMINI_API_KEY=
  GEMINI_MODEL=gemini-2.0-flash
  CLOUDFLARE_ACCOUNT_ID=
  CLOUDFLARE_API_TOKEN=
  ```
- Real values live solely in `.env.local` (gitignored) locally and in **Vercel Project Settings → Environment Variables** in production.

---

## 6. Explicit User Consent, Privacy & Data Deletion
- **Explicit Consent Gate:** Users must check an unchecked-by-default consent box before uploading their first photo (recorded with `photoConsentAccepted: true` and `photoConsentAt` timestamp).
- **Privacy Disclosure (`/privacy`):** Clearly states:
  1. What data is stored (resized selfie, facial proportion metrics, styling preferences, saved styles, try-on previews).
  2. Which third-party AI APIs receive resized images (Google Gemini Flash for hair/beard JSON; Cloudflare Workers AI with Zero Data Retention for masked try-on).
  3. **No Model Training:** StyleSense AI never uses customer photographs to train AI models.
  4. **No Sensitive Attribute Inference:** The system never infers race, ethnicity, religion, health conditions, or other sensitive personal characteristics.
- **Single-Photo & Full Account Deletion:**
  - `DELETE /api/analysis/[id]` deletes the session, its linked `face_analyses`, `hair_analyses`, `recommendations`, `tryon_jobs`, `feedback`, **and** destroys all associated Cloudinary `public_id`s via server-side signed API calls.
  - `DELETE /api/profile` performs a complete cascading wipe of all user collections and Cloudinary assets, then clears the auth session.

---

## 7. Prompt Injection, Safe Errors & Dependency Hygiene
- **Prompt Injection Defense:** User-entered fields (e.g., notes, preferences) are strictly constrained to enums or sanitized short strings via Zod and treated strictly as data—never executed as code or MongoDB queries. LLM outputs are never rendered via `dangerouslySetInnerHTML`.
- **Safe Error Handling:** Detailed error logs stay server-side (`console.error` in Vercel Function Logs); clients receive only sanitized, user-friendly JSON error messages with zero stack traces or database error strings.
- **Dependency Hygiene:** Run `npm audit` before mid-term and final milestones and remediate critical/high vulnerabilities.
