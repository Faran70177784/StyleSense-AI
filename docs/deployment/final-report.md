# StyleSense AI — Final University Project Report

> **Format:** Follows **Section 16.2 (Final Project Report — 8 Chapters + References & Appendices)** of the *Semester Project Guide: From Idea to Live AI App*.  
> **Academic Integrity Notice:** All measured metrics reflect actual verified tests. Sections requiring real user interview quotes, live Vercel URL screenshots, and live 5-user testing notes are explicitly marked `[PENDING]` for honest insertion before PDF export.

---

## Chapter 1 — Introduction

### 1.1 Problem & Motivation
Selecting a flattering hairstyle or beard style is a recurring personal grooming decision with direct financial cost and multi-week confidence impact when a cut fails. Customers commonly rely on celebrity photos that do not match their facial structure or hair texture, encounter paywalled mobile filter apps that provide no styling reasoning, and struggle to communicate technical haircut details (fade height, guard numbers, taper, beard lineups) to barbers and stylists.

### 1.2 Objectives
1. Build a complete, responsive, full-stack **Node.js / Next.js** web application deployed live on **Vercel** under a **zero-budget** constraint.
2. Engineer a genuine **Level 3 AI pipeline** separating computer vision, geometric proportion analysis, multimodal hair/beard estimation, deterministic multi-factor recommendation ranking, grounded LLM explanations, and masked virtual try-on.
3. Deliver actionable grooming outputs—especially a mobile-friendly **Barber & Salon Reference Card**—backed by strict privacy controls, persistent user history, and transparent uncertainty handling.

### 1.3 Target Users & Scope
- **Primary User:** Young adults (18–35, university students and early-career professionals) seeking confident hairstyle and beard choices on mobile or laptop.
- **Secondary Users:** Women exploring hairstyle/colour changes before salon visits, and barbers/hairstylists using client reference cards during consultations.
- **Scope:** Bounded strictly by our approved MoSCoW V1 plan (`docs/planning/project-proposal.md`)—excluding native mobile apps, salon booking marketplaces, and model training on user photos.

---

## Chapter 2 — Background & Related Work

### 2.1 Existing Solutions & Competitive Gap
Six real alternatives were analysed in `docs/research/competitor-analysis.md`:
1. **BeardStyle AI (Google Play):** Beard-only mobile preview app; lacks hairstyles, explanations, web dashboard, and barber cards.
2. **Man AI Hairstyle Photo Editor / AI Haircut App (Google Play):** Men-focused overlay photo editor without transparent multi-factor reasoning or user-correctable analysis.
3. **YouCam Makeup (Perfect Corp):** Makeup-first app locking realistic AI hairstyle tries behind consumable credits (~5 starter credits) and subscriptions (~US\$8–\$10/mo).
4. **FaceApp:** High-realism filters locked behind Pro subscriptions (~US\$5–\$10/mo) with watermarks on free exports and zero styling explanations.
5. **ChatGPT / General AI:** Unstructured text advice without reproducible geometric landmark measurement, curated catalogue filtering, before/after visual previews, or persistent grooming dashboards.
6. **Manual Barber Consultation:** Zero visual preview prior to cutting and frequent client–barber terminology miscommunication.

### 2.2 AI Techniques Selected & Why
- **MediaPipe Face Landmarker & Hair Segmenter (Apache 2.0, WASM):** Eliminates training fragile classifiers from scratch on biased/small datasets (`niten19/face-shape-dataset` is 100% female; `UniqueData` facial hair dataset has only 44 preview images), runs at \$0 cost with zero API quota.
- **Google Gemini Flash (Free Tier):** Multimodal vision input + strict JSON output for hair texture/length/density, separate beard presence/length detection, and grounded explanations.
- **Deterministic Weighted Recommender (Node.js):** Auditable, fast, non-hallucinating multi-factor ranking over a curated style catalogue.
- **Hybrid Virtual Try-On:** Instant luminance-preserving hair-mask recoloring for hair colour + Cloudflare Workers AI SD 1.5 masked inpainting (10,000 free Neurons/day, Zero Data Retention) behind a swappable `TryOnProvider` interface.

---

## Chapter 3 — Requirements

- **User Research Summary:** `[PENDING: Insert synthesis & verbatim quotes from ≥ 5 real participants recorded in docs/research/interview-results.md.]`
- **Personas:** Defined in `docs/research/target-users.md` (Primary: Hamza, 21, student visiting barbers every 3–4 weeks; Secondary: Ayesha, 23, salon client; Bilal, 28, barber).
- **Functional & Non-Functional Requirements:** 28 Functional Requirements (`FR-01`–`FR-28`), 7 Non-Functional Requirements (`NFR-01`–`NFR-07`), and Guest/User/Admin permissions matrix documented in `docs/design/requirements.md`.
- **User Stories:** 10 testable user stories (`US-01`–`US-10`) with acceptance criteria documented in `docs/design/user-stories.md`.

---

## Chapter 4 — System Design

- **Architecture (Path A — Next.js Full-Stack):** Browser runs React UI, image compression (`≤ 1280 px`), and MediaPipe WASM; all database queries, Auth.js session verification, Cloudinary signed uploads/deletes, rate limiting, and external AI calls run strictly inside Vercel Node.js API Route Handlers (`docs/design/system-architecture.md`).
- **Database Schema:** 10 normalized MongoDB collections (`users`, `user_preferences`, `analysis_sessions`, `face_analyses`, `hair_analyses`, `styles`, `recommendations`, `tryon_jobs`, `saved_styles`, `feedback`) with compound indexes including `{ userId: 1, createdAt: -1 }` (`docs/design/database-schema.md`).
- **API Design:** 15 REST endpoints covering Auth, Profile, Uploads, Face/Hair Analysis, Recommendations, Beard Pairings, Catalogue, Virtual Try-On, History, Saved Styles, Feedback, and Health Check (`docs/design/api-design.md`).
- **Wireframes & AI Pipeline:** 15 mobile-first (`360 px`) wireframes (`docs/design/wireframes.md`) and 8-stage Level 3 AI pipeline with `< 0.60` confidence checks and fallbacks (`docs/design/ai-pipeline.md`).

---

## Chapter 5 — Implementation

### 5.1 Key Modules & Architectural Decisions
- **Serverless DB Caching (`lib/db.ts`):** `global._mongooseCache` singleton avoids MongoDB Atlas connection limits across Vercel serverless cold/warm starts.
- **Security & Upload Validation (`lib/validators.ts`, `app/api/uploads/route.ts`):** Magic-byte header verification + pure-Buffer PNG/JPEG/WebP dimension parsing rejects renamed or corrupted files (`< 256×256` or `> 5 MB`) before touching Cloudinary.
- **Provider Isolation (`lib/ai.ts`, `lib/prompts.ts`, `lib/tryon-provider.ts`):** All external AI code and versioned prompts live in dedicated modules with Zod verification, 1 automatic JSON retry, strict catalogue slug filtering (preventing hallucinated styles), and deterministic fallbacks.
- **Curated Style Catalogue (`lib/style-catalogue-data.ts`):** 22 curated styles (8 Men's Hairstyles, 8 Women's Hairstyles, 6 Beard Styles) with complete suitability metadata and structured `barberSpec` objects; auto-seeds into MongoDB on first catalogue request.

### 5.2 Engineering Challenges & Solutions
1. **Gemini Free Tier Image-Output Restriction:** Verified during Phase 1 that native Gemini/Imagen image output requires paid billing. *Solved* by combining free deterministic MediaPipe hair-mask recoloring with Cloudflare Workers AI free-tier SD 1.5 inpainting (Zero Data Retention).
2. **Dataset Gender & Size Limitations:** Avoided training biased classifiers on 100%-female or 44-image sample datasets by adopting Apache 2.0 MediaPipe landmarks + transparent geometric proportion scoring + User Correction Gate.
3. **Auth.js Production Deployment on Vercel:** Configured `trustHost: true` and `AUTH_TRUST_HOST=true` so production `.vercel.app` callbacks succeed without domain errors.

---

## Chapter 6 — Testing & Evaluation

### 6.1 Automated Functional, Security & Regression Results (Verified)
- **`npm run test:ai-vision`:** **7 / 7 passed** (magic bytes, PNG dimension header parsing, corrupted buffer rejection, face quality rejection gates, 6 canonical face shapes, tilt confidence penalty, Hair/Beard Zod schema).
- **`npm run test:qa`:** Passed men's/women's/beard ranking, grounded Zod schema, graceful `TRYON_NOT_CONFIGURED` fallback, and static security audit (0 `NEXT_PUBLIC_` secret leaks, 0 `dangerouslySetInnerHTML`).
- **`tsc --noEmit` & `next build`:** **0 TypeScript errors**, **26 / 26 routes compiled cleanly** (First Load JS `106–120 kB`).
- **Live Server Smoke Test (`next start`):** Public routes returned `200`; protected endpoints returned `401` unauthenticated.

### 6.2 AI Quality Evaluation (Controlled 30-Case Geometric Benchmark)
- **Top-1 Accuracy:** `24 / 30 (80.0%)` · **Top-2 Accuracy:** `29 / 30 (96.7%)`
- **Macro Precision:** `80.8%` · **Macro Recall:** `80.0%` · **Macro F1:** `79.9%`
- **Documented Failure Modes (`docs/testing/ai-evaluation.md`):** Heavy beard jaw widening (`EV-05`), bangs forehead occlusion (`EV-20`), and borderline round/square ratios (`EV-09`, `EV-15`). Also logged calibration finding `BUG-04` (borderline softmax overconfidence).

### 6.3 Live Cloud, Real-Photo & 5-User Testing
- **Live Real-Photo Set (20–50 images, v1 vs. v2 prompts):** `[PENDING: Execute after deploying live keys and record actual accuracy in docs/testing/ai-evaluation.md.]`
- **5 Real Target User Tests:** `[PENDING: Observe 5 real users on live Vercel URL and log usability notes & fixes.]`

---

## Chapter 7 — Deployment

Documented end-to-end in `docs/deployment/deployment-guide.md`:
- **Hosting:** Vercel Hobby (free plan), auto-deploying `main` with PR preview URLs.
- **Database:** MongoDB Atlas M0 free tier (`0.0.0.0/0` network access + strong credentials).
- **Monitoring & Health:** `GET /api/health` readiness endpoint + Vercel Function Logs + per-user daily quota counters.
- **Live URL Verification:** `[PENDING: Insert live .vercel.app URL and verified screenshot evidence after deploying with real keys.]`

---

## Chapter 8 — Conclusion & Future Work

### 8.1 What Was Achieved
StyleSense AI delivers a clean, modular, zero-budget full-stack Node.js web application with genuine Level 3 AI engineering—combining client-side MediaPipe computer vision, server-side multimodal analysis, transparent multi-factor recommendations, grounded explanations, virtual try-on, Barber Reference Cards, and strong photo privacy controls.

### 8.2 Honest Limitations
- Geometric face-shape ratios are sensitive to beards, bangs, and camera distortion (mitigated via human-in-the-loop correction).
- Free-tier SD 1.5 inpainting cannot guarantee cinema-grade identity preservation.
- Upstream dependency advisories (`mongoose@8`, `next@15`, `zod@3`) require planned major-version upgrades.

### 8.3 Future Work
- Calibrate face-shape confidence temperature on real consented portraits and benchmark an optional Level 4 lightweight ONNX classifier.
- Upgrade to higher-fidelity identity-preserving try-on models (e.g., FLUX Fill / Kontext) if commercial funding is introduced.
- Add downloadable PDF/PNG Barber Reference Cards, PWA offline support, and optional Urdu barber terminology.

---

## Chapter 9 — References & Appendices

- **Primary Guide:** *Semester Project Guide: From Idea to Live AI App* (36 pages).
- **Technical References:** Next.js Docs, Vercel Docs, MongoDB Atlas & Mongoose Docs, Auth.js v5 Docs, Cloudinary Docs, Zod Docs, Google MediaPipe Solutions, Google Gemini API Docs, Cloudflare Workers AI Docs (all linked in `docs/REFERENCE_RESOURCES.md`).
- **Datasets Evaluated:** `niten19/face-shape-dataset` (CC0), `UniqueData/facial-hair-classification-dataset` (HF preview), `tapakah68/matting-hairfaces` (unverified slug), plus academic references CelebA, CelebAMask-HQ, and Figaro-1k (`docs/research/dataset-research.md`).
- **Appendix — AI-Tool Usage Declaration:** Antigravity (AI engineering assistant) assisted with planning, documentation, scaffolding, unit tests, and code review. All architectural choices, code modules, and test verifications are understood and owned by the student developer(s), with zero fabricated evidence.
