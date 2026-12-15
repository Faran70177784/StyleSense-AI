# Phase 3 — User Stories & Acceptance Criteria

> **Format:** Follows **Section 9.1 (User Stories)** of the *Semester Project Guide* so every story directly maps to a verifiable Stage 8 test case (`TC-XX`).

---

## Epic 1 — User Management & Privacy

### US-01: Account Registration & Login
> **As a** new visitor, **I want to** create an account and log in securely **so that** my face analyses, saved styles, and barber cards are privately stored across sessions.

**Acceptance Criteria:**
- Accepts valid name, email, and password (≥ 8 chars); rejects invalid inputs or duplicate emails with a clear inline message (never a raw 500 error).
- Stores password hashed with `bcryptjs` (cost ≥ 10); never exposes `passwordHash` in API responses.
- Redirects authenticated user to `/dashboard`; session survives browser refresh.
- Visiting `/dashboard`, `/analyze`, or `/history` while logged out redirects to `/login`.

### US-02: Profile Preferences & Account Deletion
> **As a** registered user, **I want to** edit my grooming preferences and delete my photos or account at any time **so that** recommendations match my routine and I retain full control over my personal photos.

**Acceptance Criteria:**
- User can update name, grooming category (`men_hair_beard` / `women_hair`), maintenance level, and style vibe, with changes persisted in MongoDB.
- Deleting a single analysis removes both the MongoDB record and its associated Cloudinary image.
- Deleting the account requires explicit confirmation, deletes all user records and Cloudinary assets, signs the user out, and redirects to `/`.

---

## Epic 2 — Photo Upload, Consent & Face Analysis

### US-03: Explicit Consent & Validated Photo Upload
> **As a** user, **I want to** give clear consent and upload a selfie from my phone or laptop **so that** StyleSense AI can safely analyse my face and hair.

**Acceptance Criteria:**
- Upload button remains disabled until the user checks the explicit photo-processing consent box (linking to the Privacy Policy).
- Accepts `JPG`, `PNG`, and `WebP` up to `5 MB`; rejects unsupported files (e.g., `.pdf`, `.gif`, `> 5 MB`) with a clear error message and makes **zero** AI calls.
- Automatically compresses/resizes accepted images to `≤ 1280 px` wide before uploading to Cloudinary.
- Shows upload progress and a clear image preview.

### US-04: AI Face Detection & Face-Shape Estimation
> **As a** user, **I want to** have my facial proportions and face shape estimated with a confidence score **so that** I understand my facial structure rather than guessing.

**Acceptance Criteria:**
- Detects faces using MediaPipe Face Landmarker; if 0 faces or > 1 face are detected, or head tilt exceeds threshold, displays clear retake instructions and blocks server AI calls.
- Extracts 478 landmarks, computes facial proportion ratios, and returns estimated face shape + confidence percentage (`0–100%`).
- If confidence `< 60%`, displays a prominent uncertainty banner advising the user to confirm/adjust the face shape or retake the photo.
- Saves the structured face analysis record linked to `userId`.

---

## Epic 3 — Hair & Beard Analysis with User Correction

### US-05: Hair & Beard Characteristic Analysis + Correction Gate
> **As a** user, **I want to** see AI-estimated hair texture, length, density, and beard status—and correct any uncertain detail—**so that** my recommendations reflect my real hair.

**Acceptance Criteria:**
- Runs MediaPipe hair segmentation + server-side Gemini Flash multimodal analysis returning Zod-validated JSON (`texture`, `length`, `density`, `currentColor`, `beardPresence`, `beardLength`, `confidence`).
- Enforces per-user daily AI limit (e.g., 10 analyses/day); returns HTTP `429` with a friendly message if exceeded.
- Displays interactive confirmation controls allowing the user to adjust face shape, hair texture, length, density, or beard status before clicking **"Generate Recommendations"**.
- Saves both original AI output and `userCorrectedAttributes` in MongoDB.

---

## Epic 4 — Explainable Hairstyle & Beard Recommendations

### US-06: Ranked Hairstyle & Coordinated Beard Recommendations
> **As a** user, **I want to** receive ranked hairstyle (and, for men, coordinated beard) recommendations with plain-language explanations **so that** I know *why* each style suits me.

**Acceptance Criteria:**
- Returns 3–5 top-ranked hairstyles from the curated catalogue matched to confirmed face shape, hair texture, hair length, density, and maintenance preference.
- For men's profiles, includes 2–3 compatible beard recommendations and coordinated hairstyle + beard pairings.
- Every recommendation card shows: match score, maintenance level, plain-language grounded explanation, and **"Preview Try-On"**, **"Save Style"**, and **"Barber Card"** actions.
- If the LLM explanation service times out, falls back gracefully to deterministic catalogue reasoning (clearly labeled) instead of failing the page.

### US-07: Browse Hairstyle & Beard Catalogues
> **As a** user, **I want to** browse and filter the men's hairstyle, women's hairstyle, and beard catalogues **so that** I can explore styles beyond my top recommendations.

**Acceptance Criteria:**
- Supports filtering by category (`men_hair`, `women_hair`, `beard`), face shape, hair texture, and maintenance level, plus keyword search.
- Displays clean empty states when no styles match the active filters.

---

## Epic 5 — Virtual Try-On & Before/After Comparison

### US-08: Hair Colour, Hairstyle & Beard Virtual Try-On
> **As a** user, **I want to** virtually preview a recommended hair colour, hairstyle, or beard on my own photo with a before/after slider **so that** I feel confident before visiting a barber or salon.

**Acceptance Criteria:**
- **Hair colour preview:** Applies instant luminance-preserving colour blending to the MediaPipe hair mask with zero API wait.
- **Hairstyle / beard preview:** Sends the resized photo + computed hair/jaw mask to the Node.js `/api/tryon` endpoint (Cloudflare Workers AI inpainting, per-user daily cap enforced, core face unmasked).
- Displays a loading indicator while generating, an interactive **Before / After comparison slider** when ready, and an explicit *"AI Simulation Preview — actual salon results vary"* notice.
- Saves the generated preview to Cloudinary + MongoDB (`tryons` collection) and allows toggling **Favourite**.
- Handles API timeouts or rate limits gracefully with a clear retry/fallback message.

---

## Epic 6 — Barber Reference Card, Dashboard, History & Feedback

### US-09: Barber & Salon Reference Card
> **As a** customer sitting in the barber chair, **I want to** open a structured Barber/Salon Reference Card on my phone **so that** my barber knows the exact fade, lengths, beard lines, and styling instructions.

**Acceptance Criteria:**
- Displays style name, reference/try-on preview image, Top style & length, Side style & fade/taper type, Back/neckline style, Beard details (when applicable), and daily styling notes.
- Renders cleanly without horizontal scrolling on a `360 px` wide phone screen.
- Accessible both immediately after recommendation and anytime later from History / Saved Styles.

### US-10: Personal Dashboard, History & Accuracy Feedback
> **As a** returning user, **I want to** view my past analyses, saved styles, dashboard insights, and rate AI accuracy **so that** I can track my grooming choices over time.

**Acceptance Criteria:**
- Dashboard shows total analyses, saved styles, favourite try-ons, recent analyses, and summary insights/charts (with friendly empty states for brand-new accounts).
- History page supports filtering/search and pagination; clicking any past analysis opens its full results, recommendations, and barber card.
- Users cannot view or modify another user's analysis or try-on by changing an ID in the URL (returns HTTP `404`).
- Clicking **"Was this accurate?"** (Yes/No + optional note) stores a record in `feedback` and displays a confirmation toast.
