# StyleSense AI — System Design Specification

**Live Production URL:** `https://stylesense-ai-redesign.vercel.app/`  
**Architecture Pattern:** Full-Stack Next.js 15 App Router + Node.js Route Handlers + MongoDB Atlas (Path A)

---

## 1. User Stories & Testable Acceptance Criteria

| ID | User Story | Testable Acceptance Criteria |
|---|---|---|
| **US-01** | As a new visitor, I want to register an account, log in, log out, and reset/delete my account so my grooming history stays private. | - `POST /api/auth/register` validates inputs with Zod, hashes passwords with `bcryptjs` (`cost = 10`), enforces IP rate limiting (`429` above limit), and returns `409` on duplicate emails.<br>- Protected pages (`/dashboard`, `/analyze`, `/saved`, `/history`, `/settings`, `/admin`) redirect unauthenticated visitors (`307 -> /login`).<br>- `DELETE /api/profile` cascades deletion across all user-owned MongoDB collections and queued remote Cloudinary assets. |
| **US-02** | As a user uploading a portrait, I want explicit granular consent and automatic metadata removal before analysis runs. | - Four separate checkboxes (`processForAnalysis`, `storeImageForHistory`, `externalGenerativePreview`, `academicEvaluationUse`) all default to `false`.<br>- Images are resized/re-encoded in-browser to `<= 1280px` JPEG, stripping EXIF/GPS metadata.<br>- Server enforces magic-byte validation (`JPG/PNG/WebP`), `<= 4 MB` size cap, `>= 256×256` dimensions, and active session consent (`403` when absent/withdrawn). |
| **US-03** | As a user analyzing my face, I want transparent landmark ratios, a confidence indicator, and a manual override gate if lighting or pose is uncertain. | - Browser MediaPipe Face Landmarker extracts 478 landmarks and rejects `0` faces, `> 1` faces, extreme pose tilt, or blur.<br>- `POST /api/analysis/face` validates client ratios (`lengthToWidth`, `foreheadToJaw`, `cheekboneToJaw`, `chinAngleDeg`) via Zod and assigns a heuristic confidence score (`0.00–1.00`).<br>- If confidence `< 0.60`, `/analyze/[id]` highlights an explicit **"Retake or Upload a Clearer Photo"** button alongside manual trait/shape confirmation. |
| **US-04** | As a user seeking a new haircut or beard style, I want personalized, explainable recommendations grounded strictly in the curated catalogue. | - `POST /api/recommendations` and `POST /api/recommendations/beards` rank the 27-style curated catalogue using a 5-factor formula (Face Shape 30, Hair Texture 25, Length/Density 20, Maintenance 15, Vibe/Pairing 10).<br>- Optional Gemini LLM explanations pass history summary context (`historySummary`) and validate strictly against candidate slugs via Zod (`1` automatic retry on malformed JSON, deterministic fallback if unavailable).<br>- Users can compare two hairstyles side-by-side (`Compare` modal). |
| **US-05** | As a barbershop/salon visitor, I want to create, view, print, edit, and delete structured Barber Reference Cards. | - `BarberCardModal` renders top/length/sides/fade/back/beard/styling specs cleanly and isolates a single-page print sheet via React Portal + `@media print`.<br>- `POST /api/barber-cards` creates persisted cards; `PATCH /api/barber-cards/[id]` updates title, guard specs, and custom notes; `DELETE /api/barber-cards/[id]` removes owned cards cleanly from `/saved` and `/dashboard`. |
| **US-06** | As a user exploring hair colours, I want an instant on-device hair tint preview with a before/after slider. | - Browser MediaPipe `ImageSegmenter` (`hair_segmenter.tflite`) isolates the hair mask locally and caches it per portrait.<br>- Luminance-preserving tint blending with smoothstep edge feathering renders instant swatch comparisons without consuming external generative quotas.<br>- Experimental generative try-on (`POST /api/tryon`) stays disabled by default (`ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`) and requires explicit session consent (`403`). |
| **US-07** | As a returning user, I want searchable, filterable history, dashboard insights, and an accuracy feedback loop. | - `GET /api/history` supports search (`q`), `faceShape`, `status`, and pagination (`page`, `limit`).<br>- `GET /api/stats` drives zero-CLS SVG charts on `/dashboard` (7-day activity trend, confirmed face shapes, feedback accuracy rate).<br>- `"Was this accurate?"` submits via `POST /api/analysis/[id]/feedback` and restores persisted feedback on reload via `GET /api/analysis/[id]/feedback`. |

---

## 2. Mobile-First Screen & Wireframe Inventory

All routes are built mobile-first (`360px` baseline with bottom tab navigation inside `AppShell` and drawer navigation in `PublicHeader`):

| Route | Access | Key Mobile/Desktop Elements |
|---|---|---|
| `/` | Public | Editorial hero, primary CTAs, Sample Consultation Barber Card preview, 5-step pipeline walkthrough, privacy guarantee cards, FAQ, footer |
| `/catalogue/hairstyles`, `/catalogue/beards` | Public | Responsive search/filter/sort bar, dismissible active-filter chips, skeleton grid, Style Details modal, Barber Card modal |
| `/about`, `/privacy`, `/terms`, `/contact` | Public | Transparent scoring methodology, consent/retention rules, terms, validated MongoDB-backed contact form |
| `/login`, `/register` | Public (Auth) | `autoComplete` fields, password show/hide toggle, live password rule checklist, grooming category selector |
| `/onboarding` | Protected | Skippable optional style preferences (`genderFocus`: `mens`/`womens`/`all`, length, texture, density, maintenance, vibe, beard) |
| `/dashboard` | Protected | Daily quota pills, metrics, 3 SVG Analytics Charts, **Next Trim Countdown** & Routine widget, Saved Try-On Lookbook, Recent Analyses, Barber Cards |
| `/assistant` | Protected | Grounded **AI Stylist Assistant** thread sidebar, starter chips, clickable style pills, 1-click Save Consultation Card / Add to Routine (also via Slide-Over Drawer) |
| `/routine` | Protected | Daily/weekly grooming steps checklist, active product shelf, last haircut date, configurable trim interval & Next Trim Countdown |
| `/card/[shareToken]` | Public (Opt-In) | Read-only shared Salon/Barber Consultation Card with inline QR SVG and zero personal photos/email exposed |
| `/analyze` | Protected | 4-step `AnalysisStepper`, photo dropzone/camera capture, client `1280px` EXIF-strip compressor, 4 opt-in consent checkboxes |
| `/analyze/[id]` | Protected | Measured geometric ratios, `< 60%` retake CTA, CV hair coverage notice, manual trait confirmation gate (`unknown` honesty), `FeedbackWidget` |
| `/analyze/[id]/recommendations` | Protected | Confirmed profile summary bar, 5-factor score breakdowns, Compare modal, Beard pairings, persisted `"Was this accurate?"` `FeedbackWidget` |
| `/tryon/[analysisId]` | Protected | Cached MediaPipe hair-colour tinting, swatch presets, intensity slider, draggable `BeforeAfterSlider`, Download/Reset, experimental guard |
| `/saved` | Protected | Tabbed bookmarked styles (`All/Hairstyles/Beards`) + full-CRUD Saved Barber Reference Cards (`View/Print`, `Edit`, `Delete`) |
| `/history` | Protected | Search (`q`), Face Shape & Status dropdown filters, paginated session list, inline feedback toggle, single-session delete |
| `/settings` | Protected | Profile & preference editor, Consent Withdrawal (`DELETE /api/consent`), permanent cascading Account Deletion (`DELETE /api/profile`) |
| `/admin` | Admin (`role === "admin"`) | Server-verified style catalogue deletion & Contact/Feedback review console |

---

## 3. System Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["User's Browser (Phone 360px+ / Desktop)"]
        UI["Next.js React UI & PWA"]
        MP["MediaPipe WASM<br/>(BlazeFace + 478 Landmarks + Hair Segmenter)"]
        Canvas["Canvas Compression (<=1280px, EXIF strip)<br/>& Local Hair-Colour Tint"]
    end

    subgraph Vercel["Vercel Serverless (Next.js 15 Node.js Backend)"]
        Auth["Auth.js v5 Middleware & Rate Limiter"]
        API["App Router API Handlers (/api/*)<br/>Zod Input/Output Verification"]
        AIMod["lib/ai.ts + lib/prompts.ts<br/>5-Factor Recommender + Retry + Fallback"]
        Cron["Deletion Retry Worker<br/>(/api/internal/process-deletions)"]
    end

    subgraph External["Managed Services (Server-Only Secrets)"]
        DB["MongoDB Atlas M0<br/>Database: stylesense (readWrite user)"]
        Gemini["Google Gemini API<br/>(Optional Text-Only Explanations)"]
        Cloud["Cloudinary Private Delivery<br/>(Optional Opt-In Photo Storage)"]
        CF["Cloudflare Workers AI FLUX.2<br/>(Experimental, Disabled by Default)"]
    end

    UI --> MP
    MP --> Canvas
    Canvas -- "HTTPS + Session Cookie + Numeric Ratios / EXIF-Stripped File" --> Auth
    Auth --> API
    API --> AIMod
    API -- "Pooled Mongoose (lib/db.ts)" --> DB
    Cron -- "Bearer CRON_SECRET" --> DB
    AIMod -. "TEXT-ONLY (If GEMINI_API_KEY set)" .-> Gemini
    API -. "Only if storeImageForHistory=true" .-> Cloud
    Cron -. "Idempotent Asset Cleanup" .-> Cloud
    API -. "Blocked unless consent + flag=true" .-> CF
```

---

## 4. MongoDB Schema Summary

All database operations run server-side through the cached Mongoose connector (`lib/db.ts`).

| Collection (`models/*.ts`) | Key Fields | Indexes & Relationships |
|---|---|---|
| `users` (`User.ts`) | `_id`, `name`, `email` (unique), `passwordHash` (`select: false`), `role` (`user`/`admin`), `photoConsentAccepted`, `dailyQuota` | Unique index on `email`. Parent entity for all user-owned collections. |
| `userpreferences` (`UserPreference.ts`) | `userId` (unique ref `User`), `groomingCategory`, `preferredLength`, `hairTexture`, `hairDensity`, `maintenanceLevel`, `styleVibe`, `beardPreference`, `onboardingCompleted` | Unique index on `userId` (`1:1` with `User`). |
| `styles` (`Style.ts`) | `slug` (unique), `name`, `category` (`men_hair`/`women_hair`/`beard`), `suitableFaceShapes[]`, `suitableTextures[]`, `suitableLengths[]`, `suitableDensities[]`, `maintenanceLevel`, `styleVibes[]`, `pairedBeardSlugs[]`, `barberSpec` | Unique index on `slug`, compound index on `{ category, maintenanceLevel }`. 31 curated styles additively seeded cleanly (`lib/catalogue-seed.ts`). |
| `consentrecords` (`ConsentRecord.ts`) | `userId`, `sessionId`, `processForAnalysis`, `storeImageForHistory`, `externalGenerativePreview`, `academicEvaluationUse`, `consentVersion`, `withdrawnAt`, `expiresAt` | Indexes `{ userId: 1, createdAt: -1 }` and `{ userId: 1, sessionId: 1, withdrawnAt: 1 }`. |
| `analysissessions` (`AnalysisSession.ts`) | `userId`, `sourceImageUrl`, `sourceImagePublicId`, `status`, `faceAnalysisId`, `hairAnalysisId`, `confirmedFaceShape`, `topStyleName` | Compound index `{ userId: 1, createdAt: -1 }`. |
| `faceanalyses` (`FaceAnalysis.ts`) | `sessionId`, `userId`, `boundingBox`, `qualityChecks`, `ratios`, `estimatedFaceShape`, `secondaryFaceShape`, `confidence`, `userCorrectedFaceShape` | Indexed on `sessionId`, `{ userId: 1, createdAt: -1 }`. |
| `hairanalyses` (`HairAnalysis.ts`) | `sessionId`, `userId`, `segmentationCoverage`, `aiEstimates`, `userConfirmed`, `wasCorrectedByUser`, `modelVersion` | Indexed on `sessionId`, `userId`. |
| `recommendations` (`Recommendation.ts`) | `userId`, `sessionId`, `recommendationType` (`hairstyle`/`beard`), `items[]` (with `scoreBreakdown` & `barberCard`), `explanationSource`, `modelVersion` | Compound indexes `{ sessionId: 1, recommendationType: 1 }` and `{ userId: 1, createdAt: -1 }`. |
| `barbercards` (`BarberCard.ts`) | `userId`, `sessionId`, `tryOnJobId`, `tryOnPreviewUrl`, `shareToken`, `isPublicShared`, `title`, `hairstyleName`, `topStyle`..`stylingInstructions`, `barberNotes` | Compound index `{ userId: 1, createdAt: -1 }` and sparse unique index `{ shareToken: 1 }`. Supports CRUD + QR sharing. |
| `savedstyles` (`SavedStyle.ts`) | `userId`, `styleId`, `sessionId`, `notes` | Unique `{ userId: 1, styleId: 1 }`, `{ userId: 1, createdAt: -1 }`. |
| `feedbacks` (`Feedback.ts`) | `userId`, `sessionId`, `targetType`, `wasAccurate` (bool), `comment` | Indexes `{ userId: 1, sessionId: 1, targetType: 1 }` and `{ userId: 1, createdAt: -1 }`. |
| `tryonjobs` (`TryOnJob.ts`) | `userId`, `sessionId`, `analysisId`, `hairstyleId`, `hairstyleName`, `beardId`, `beardName`, `prompt`, `modelUsed`, `provider`, `quotaConsumed`, `savedToLookbook`, `resultImagePublicId` | Compound indexes `{ userId: 1, analysisId: 1, createdAt: -1 }`, `{ userId: 1, savedToLookbook: 1, createdAt: -1 }`. |
| `assistantthreads` (`AssistantThread.ts`) | `userId`, `title`, `messages[]` (role, content, slugs, steps, suggestedCardDraft, modelUsed, source), `updatedAt` | Compound index `{ userId: 1, updatedAt: -1 }`. |
| `routinelogs` (`RoutineLog.ts`) | `userId` (unique), `steps[]`, `products[]`, `lastHaircutDate`, `trimIntervalWeeks`, `lastCheckInDateKey` | Unique index on `userId` + `{ userId: 1, updatedAt: -1 }`. |
| `ratelimits` (`RateLimit.ts`) | `key` (unique fixed-window bucket), `count`, `expiresAt` | MongoDB TTL index (`expireAfterSeconds: 0` on `expiresAt`) for serverless-safe persistent rate limiting. |
| `pendingdeletions` (`PendingDeletion.ts`) | `publicId`, `reason`, `status`, `attempts`, `nextRetryAt`, `leaseUntil` | Compound indexes `{ status: 1, nextRetryAt: 1 }` for safe background retry cleanup. |
| `contactmessages` (`ContactMessage.ts`) | `name`, `email`, `subject`, `message` | Indexed `{ createdAt: -1 }`. |

---

## 5. REST API Design Table

| Method | Endpoint | Purpose | Auth & Rate Limit / Safeguard |
|---|---|---|---|
| `GET` | `/api/health`, `/api/health/live` | DB/Auth readiness probe (`200`/`503`) & liveness probe (`200`) | Public (sanitized booleans only; no secrets) |
| `POST` | `/api/auth/register` | Create user + default preferences (`bcryptjs` hash) | Public · IP rate limit `10 / 15 min` (`429`) + Zod |
| `GET/POST` | `/api/auth/[...nextauth]` | Auth.js v5 session & credential login | Public · IP limit `30 / 15 min` + per-email `10 / 15 min` (`429`) |
| `GET` | `/api/catalogue` | Browse/filter curated styles (`mongodb` with static fallback) | Public read-only |
| `POST` | `/api/contact` | Persist contact inquiry | Public · Zod validated |
| `GET/PATCH/DELETE` | `/api/profile` | View/update profile & preferences; permanent cascading account deletion | User session · Remote asset retry-safe deletion |
| `GET` | `/api/stats` | Aggregated user analytics (7-day activity, face shapes, feedback accuracy) | User session (`userId`-scoped) |
| `GET/POST/DELETE` | `/api/consent` | Persist session consent or withdraw processing consent | User session (`userId`-scoped) |
| `POST` | `/api/uploads` | Validate magic bytes/size/dimensions; store privately if consented, else ephemeral | User session + active `consentId` (`403`) |
| `POST` | `/api/analysis/face` | Validate client ratios + compute face shape + heuristic quality score | User session + `processForAnalysis` consent |
| `POST` | `/api/analysis/hair` | Record vision hair mask coverage & initialize unconfirmed hair traits | User session + `processForAnalysis` consent |
| `GET/PATCH/DELETE` | `/api/analysis/[id]` | Read full session, save user corrections, or delete single session | User session (`userId` ownership check) |
| `GET/POST` | `/api/analysis/[id]/feedback` | Load or record `"Was this accurate?"` feedback for a session | User session (`userId` + `sessionId` ownership check) |
| `POST` | `/api/recommendations`, `/api/recommendations/beards` | Rank styles via 5-factor formula + optional grounded LLM explanations | User session + active session consent (`403`) + rate limit |
| `GET/POST` | `/api/barber-cards` | List or create saved Barber Reference Cards | User session + Zod |
| `PATCH/DELETE` | `/api/barber-cards/[id]` | Edit or delete a saved Barber Reference Card | User session (`userId` ownership check) + Zod |
| `GET/POST/DELETE` | `/api/saved` | Manage bookmarked styles | User session (`userId` ownership check) |
| `GET` | `/api/history` | Search, filter (`faceShape`, `status`), and paginate (`page`, `limit`) sessions | User session (`userId`-scoped) |
| `GET/POST/DELETE` | `/api/assistant` | Persistent AI Stylist threads & grounded responses | Auth checked before `req.json()`, injection guard, `30/day` quota (`429`) |
| `GET/POST/PATCH/DELETE` | `/api/routine` | Daily/weekly grooming steps, products & haircut cadence | User session (`userId`-scoped) + Zod discriminated union |
| `POST` | `/api/barber-cards/[id]/share` | Enable, regenerate, or revoke Barber Card `shareToken` | User session (`userId` ownership check) + Zod |
| `GET` | `/api/barber-cards/public/[shareToken]` | Read-only shared consultation card (`isPublicShared: true`) | Public (`404` when revoked/missing; zero PII/photos) |
| `POST` | `/api/tryon/generate`, `/api/tryon` | External generative try-on + cloud colour-save quota enforcement | User session + explicit external consent (`403`) + daily cap (`429`) |
| `GET/POST` | `/api/tryon/lookbook`, `/api/tryon/capabilities` | Saved try-on lookbook & safe server capability status | User session (`userId`-scoped) |
| `GET/POST` | `/api/images/[kind]/[id]` | Short-lived private signed Cloudinary proxy | User session (`userId` ownership verification) |
| `GET/POST` | `/api/internal/process-deletions` | Execute `PendingDeletion` batch retries cleanly | Bearer `CRON_SECRET` (`401` / `503`) |
| `GET/DELETE` | `/api/admin/styles`, `GET /api/admin/messages` | Admin catalogue & inbox management | User session with `role === "admin"` (`403`) |
