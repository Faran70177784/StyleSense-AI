# StyleSense AI — Final Submission Report, Proposal Pack, Demo Script & Viva Guide

> Aligned strictly with **University AI Full-Stack Project Guide** (Appendix A, Section 16.2, Section 16.3, Section 16.4, Section 19, and Appendix B).

---

## Part 1: Appendix A Proposal Alignment & Idea Quality Test (`13 / 16`)

- **Project Title:** **StyleSense AI** — *Your Face. Your Style. Your Confidence.*
- **One-Line Pitch:** For young adults (ages 18–35) who struggle to select flattering hairstyles or beard styles and communicate specifications cleanly to barbers/stylists, **StyleSense AI** is a responsive Next.js full-stack web app combining on-device MediaPipe facial landmark analysis, user-confirmed hair attributes, 5-factor recommendation ranking, browser hair-colour tinting, and printable Barber Reference Cards.
- **Idea Quality Test Score (`docs/planning/idea-quality-test.md`):** **13 / 16** (meets threshold `>= 12/16`, zero `0`s; Criteria 1 & 2 scored conservatively `1/2` awaiting completion of 5 genuine user interviews in `docs/testing-report.md`; Criterion 7 scored `1/2` with experimental FLUX.2 scoped as optional non-mandatory).
- **Two Backup Ideas:** (1) *CampusFlow* (Past-Paper & Weak-Topic Revision Coach), (2) *BillWise* (Household Electricity Tariff Slab Analyzer).

---

## Part 2: Final Project Report Structure (Guide Section 16.2 — Chapters 1–8)

### Chapter 1 — Introduction
- **Motivation & Problem:** Choosing a haircut or beard style from celebrity reference photos frequently causes facial-proportion mismatch and chairside miscommunication between clients and barbers/stylists.
- **Objectives:** Build an explainable, privacy-first, zero-budget-compatible Node.js full-stack styling consultation platform deployed publicly on Vercel with persistent MongoDB storage and Auth.js v5 authentication.
- **Scope:** Curated 27-style Men's, Women's, and Beard catalogue; Ephemeral or consented photo upload; MediaPipe 478-landmark geometric estimation + Hair Segmenter tinting; weighted ranking with optional Gemini explanations; full-CRUD Barber Reference Cards; filterable History; Dashboard analytics; and Admin console.

### Chapter 2 — Background & Related Work
- Existing alternatives suffer clear gaps: paywalled filter apps (*FaceApp*, *YouCam Makeup*) lack geometric transparency and barber specs; Google Play overlay apps (*BeardStyle AI*) lack hair + beard pairing and user history; and generic chatbots (*ChatGPT*) lack facial measurements, visual preview sliders, and curated persistence.
- Technical stack choices are grounded in zero-budget feasibility (`Next.js 15 App Router`, `React 19`, `TypeScript`, `Tailwind CSS v4`, `MongoDB Atlas M0`, `Auth.js v5`, `@mediapipe/tasks-vision` Apache 2.0, `Zod`).

### Chapter 3 — Requirements & Design
- Covered in full detail inside [docs/system-design.md](file:///C:/Users/alifa/.gemini/antigravity/scratch/StyleSense-AI/docs/system-design.md) (User Stories `US-01`..`US-07`, mobile-first wireframes `360px+`, Mermaid architecture, 15 MongoDB collections with `{ userId, createdAt }` compound indexes, and 22 REST API route handlers).
- **Pending User Research Notice:** 5 genuine user interviews remain cleanly templated in [docs/testing-report.md](file:///C:/Users/alifa/.gemini/antigravity/scratch/StyleSense-AI/docs/testing-report.md) for author completion without fabricated quotes.

### Chapter 4 — Implementation Highlights & Key Engineering Decisions
1. **7-Step Engineered AI Pipeline (`lib/ai.ts`, `lib/prompts.ts`, `lib/recommender.ts`):** Separates provider calls (`lib/ai.ts`) and versioned prompts (`lib/prompts.ts`, `rec-explain-v1.1`) from route handlers, adds `historySummary` awareness, performs 1 automatic strict JSON retry on malformed output, and falls back deterministically when `GEMINI_API_KEY` is unconfigured.
2. **Privacy-By-Default Vision Architecture (`lib/mediapipe-client.ts`, `app/(protected)/analyze/page.tsx`):** Performs face landmarking (`478` points) and hair segmentation locally via MediaPipe WASM; client canvas compresses uploads (`<= 1280px`) and strips EXIF/GPS metadata; raw photos are never transmitted to Gemini Free Tier, and Cloudinary upload happens only on explicit `storeImageForHistory` opt-in.
3. **Serverless Connection Reuse & Rate Limiting (`lib/db.ts`, `lib/rate-limit.ts`):** Caches the Mongoose connection on `globalThis` across serverless invocations and persists rate limits in MongoDB TTL documents (`RateLimit`) rather than volatile in-memory maps.
4. **Full CRUD & Isolated Print UX (`app/api/barber-cards/[id]/route.ts`, `BarberCardModal.tsx`):** Supports Create, Read, Edit (`PATCH`), Delete, plain-text copy, and single-page React-Portal `@media print` isolation.

### Chapter 5 — Testing & Evaluation
- Automated test suites (`test:ai-vision`, `test:qa`, `test:security`, `test:mongodb`, `test:smoke`) and 24 formal manual/E2E test cases verified against live Preview/Production deployments (see [docs/testing-report.md](file:///C:/Users/alifa/.gemini/antigravity/scratch/StyleSense-AI/docs/testing-report.md) and [docs/ai-evaluation.md](file:///C:/Users/alifa/.gemini/antigravity/scratch/StyleSense-AI/docs/ai-evaluation.md)).

### Chapter 6 — Deployment & Security Operations
- Hosted on Vercel (`https://stylesense-ai-redesign.vercel.app/`) connected via `main` on `Faran70177784/StyleSense-AI`.
- MongoDB Atlas user `70177784_db_user` hardened strictly to least-privilege `readWrite@stylesense`.
- Production secrets (`AUTH_SECRET`, `CRON_SECRET`, `MONGODB_URI`) scoped to Vercel Production cleanly, separate from Preview secrets, with zero secrets in Git or frontend bundles.

### Chapter 7 — Conclusion, Honest Limitations & Future Work
- **Achieved:** A live, authenticated, mobile-first full-stack AI platform with clean 7-step verification, persistent feedback analytics, and full Barber Card CRUD.
- **Honest Limitations:** Geometric face-shape estimation (`73.3%` Top-1 on synthetic 30-case fixture) is affected by pose/lighting/beard occlusion; browser hair try-on tints colour shades rather than altering 3D haircut geometry (`FLUX.2` remains experimental/disabled); 5 real user interviews remain to be conducted by the student author.
- **Future Work:** Complete the 5-user field study, benchmark FLUX.2 Klein 4B against identity-preservation metrics on consented test sets, and enable optional Cloudinary private storage on commercial hosting tiers.

---

## Part 3: Timed 3–5 Minute Demo Video Script (Guide Section 16.3)

| Segment | Timing | Live Demo Actions & Narration Cue |
|---|---|---|
| **1. Problem & Target User** | `0:00 – 0:30` | Show the live landing page (`https://stylesense-ai-redesign.vercel.app/`) on laptop & mobile viewport. Explain why clients struggle matching styles to face shape and explaining guard lengths to barbers. |
| **2. Live Core Workflow & Error Handling** | `0:30 – 3:00` | Sign in using the evaluator account (`evaluator@stylesense.demo`), open `/analyze`, show the 4 opt-in consent checkboxes defaulting to `false`, demonstrate the quality/non-face error gate briefly, then open an analyzed session (`/analyze/[id]` -> show `< 60%` retake prompt & manual trait confirmation -> `/recommendations` -> 5-factor score breakdowns & persisted `"Was this accurate?"` feedback -> Barber Card `Save Card`, `Edit`, and print sheet -> `/tryon/[analysisId]` draggable Hair-Colour slider). |
| **3. Dashboard, History & Architecture Under the Hood** | `3:00 – 4:15` | Show `/dashboard` (`AnalyticsCharts` 7-day trend, face-shape distribution, feedback accuracy donut) and filterable `/history`. Briefly walk through `lib/ai.ts`, `lib/prompts.ts` (`rec-explain-v1.1`), `lib/db.ts`, and `app/api/barber-cards/[id]/route.ts`. |
| **4. Evaluation, Limitations & Future Work** | `4:15 – 4:50` | Summarize `npm run test:qa` (73.3% Top-1 / 90.0% Top-2 on synthetic fixture), real-portrait validation, honest geometric/tint limitations, and least-privilege `readWrite@stylesense` security. |

---

## Part 4: Viva Preparation Q&A (Guide Section 16.4 — Mapped to Exact Files)

1. **Q: Walk me through what happens, from click to database, when a user analyzes a photo.**  
   **A:** On `/analyze` (`app/(protected)/analyze/page.tsx`), `compressAndStripExif()` resizes to `<= 1280px` and strips EXIF/GPS metadata. `runClientFaceAndHairVision()` (`lib/mediapipe-client.ts`) extracts 478 landmarks & hair segmentation locally and checks blur/pose/lighting (`validateFaceQuality` in `lib/face-shape.ts`). Next, `POST /api/consent` persists opt-in `ConsentRecord`, `POST /api/uploads` validates magic bytes + dimensions and creates an `AnalysisSession` (ephemeral unless `storeImageForHistory` is `true`), `POST /api/analysis/face` validates numeric ratios with Zod (`FaceAnalysisSchema` in `lib/validators.ts`) and saves `FaceAnalysis`, and `POST /api/recommendations` ranks the 27-style catalogue (`lib/recommender.ts`) + optionally invokes `generateGroundedStyleExplanations()` (`lib/ai.ts`) with Zod verification and persists `Recommendation`.

2. **Q: Where do you validate input and verify that records belong to the logged-in user?**  
   **A:** Input validation uses centralized Zod schemas in `lib/validators.ts` across all API routes (`RegisterSchema`, `FaceAnalysisSchema`, `BarberCardSchema`, `BarberCardUpdateSchema`, `SessionFeedbackSchema`). Every protected route calls `getCurrentUser()` (`lib/auth.ts`) and scopes Mongoose queries explicitly by `userId: authUser.id` (for example `AnalysisSession.findOne({ _id: id, userId: authUser.id })` in `app/api/analysis/[id]/route.ts`, `app/api/analysis/[id]/feedback/route.ts`, and `BarberCard.findOneAndUpdate({ _id: id, userId: authUser.id }, ...)` in `app/api/barber-cards/[id]/route.ts`). Returning `404` on unowned IDs prevents cross-user enumeration.

3. **Q: What happens if Gemini returns malformed JSON, times out, or `GEMINI_API_KEY` is missing?**  
   **A:** In `lib/ai.ts`, `generateGroundedStyleExplanations()` parses responses with `extractJsonObject()` + `GroundedExplanationsSchema.safeParse()` and filters strictly against `allowedSlugs`. On malformed JSON or invalid schema, it performs **1 automatic strict JSON retry**; if `GEMINI_API_KEY` is missing, quota (`429`) hits, or retry fails, it returns `null` so `POST /api/recommendations` seamlessly falls back to `deterministicExplanation` (`explanationSource: "deterministic_fallback"`) with zero app crash.

4. **Q: How did you measure AI accuracy?**  
   **A:** We separate deterministic geometric evaluation from subjective styling preference (`docs/ai-evaluation.md`): (1) a 30-case synthetic geometric benchmark (`scripts/run-qa-evaluation.ts`) yielding 22/30 Top-1 (73.3%), 27/30 Top-2 (90.0%), and 78.5% Macro F1; (2) single exploratory real-portrait validation revealing mask bleed & dark-hair lift improvements; and (3) persisted user `"Was this accurate?"` feedback (`POST /api/analysis/[id]/feedback`) aggregated in `/api/stats` and shown on `/dashboard`.

5. **Q: Why did you choose Next.js App Router, MongoDB Atlas, Auth.js v5, and MediaPipe?**  
   **A:** Next.js App Router + Route Handlers deploys natively as a single Node.js full-stack unit on Vercel (`lib/db.ts` caches Mongoose across invocations). MongoDB Atlas stores nested facial ratios, multi-item recommendation breakdowns, and TTL rate limits cleanly under a least-privilege `readWrite@stylesense` account. Auth.js v5 with `bcryptjs` handles secure JWT sessions (`trustHost: true`). MediaPipe runs computer vision client-side via Apache 2.0 WebAssembly at zero server/API cost without uploading raw user photos to free-tier LLMs.

---

## Part 5: Academic Integrity & AI Coding Tool Declaration (Guide Section 19)

In accordance with Section 19 of the Semester Project Guide:
- **Open-Source Libraries & Models Used:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Mongoose, Auth.js v5 (`next-auth`), `bcryptjs`, `zod`, `lucide-react`, `@mediapipe/tasks-vision` (Face Landmarker & Hair Segmenter — Apache 2.0), and optional Cloudinary SDK.
- **AI Coding Assistants Used:** Antigravity / AI coding assistance was used as an engineering productivity aid for architecture scaffolding, TypeScript boilerplate, UI layout refactoring, security test authoring, and documentation structuring. Every route handler, Zod schema, AI integration module (`lib/ai.ts`, `lib/prompts.ts`), database model, test script, and UI component has been inspected, executed against real builds and live deployments, and debugged directly by the project team, who can explain and modify any line in the viva.
- **Honesty Commitment:** Zero user interview quotes or human usability test logs were fabricated; placeholder templates in [docs/testing-report.md](file:///C:/Users/alifa/.gemini/antigravity/scratch/StyleSense-AI/docs/testing-report.md) await genuine participant input.
