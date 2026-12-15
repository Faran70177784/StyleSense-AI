# StyleSense AI — Final Presentation Deck (12 Slides)

> **Target Duration:** 8–10 minutes presentation + live demo + Q&A / Viva.

---

## Slide 1 — Title Slide
- **Title:** StyleSense AI — *Your Face. Your Style. Your Confidence.*
- **Subtitle:** AI-Powered Personal Hairstyle, Beard & Grooming Recommendation Platform
- **Details:** Student Name(s) & ID(s) · Course & Semester · Live Vercel URL (`[Insert Live URL]`)
- **Speaker Note:** Open with the one-line pitch: measurable face/hair analysis + explainable recommendations + virtual try-on + Barber Reference Card in one free responsive web app.

## Slide 2 — The Problem
- Choosing a haircut or beard style from celebrity photos leads to mismatched cuts, wasted grooming spend, and multi-week regrowth regret.
- Existing mobile apps (*FaceApp*, *YouCam*, *BeardStyle AI*) either lock realistic styles behind subscriptions/credits or offer zero styling reasoning.
- Everyday clients lack barbering terminology (fade height, guard numbers, taper, beard lines), causing chairside miscommunication.
- `[Insert 1–2 real participant quotes from docs/research/interview-results.md]`

## Slide 3 — Proposed Solution (7-Step User Flow)
1. Register/Login & set grooming preferences (Men's Hair + Beard or Women's Hair).
2. Accept explicit photo consent & upload front-facing selfie.
3. MediaPipe CV extracts 478 facial landmarks & hair mask; Gemini analyses hair & beard traits.
4. **Human-in-the-Loop Gate:** User confirms or corrects uncertain estimates (`< 60%` confidence).
5. Weighted multi-factor engine ranks curated styles + grounded LLM explains *why*.
6. Virtual Try-On (instant hair colour mask + masked hairstyle/beard preview) with Before/After slider.
7. Mobile-friendly **Barber & Salon Reference Card** + saved history & dashboard.

## Slide 4 — System Architecture (Next.js Full-Stack — Path A)
- **Strict Security Boundary:** Browser runs React UI, image compression (`≤ 1280 px`), and Apache 2.0 MediaPipe WASM.
- All DB queries, Auth.js session verification, Cloudinary signed uploads/deletes, rate limiting, and Gemini/Cloudflare API calls execute strictly inside **Vercel Node.js API Route Handlers**.
- *(Embed architecture diagram from `docs/design/system-architecture.md`.)*

## Slide 5 — Level 3 AI Pipeline (5 Separated Subsystems)
1. **Image Validation & Quality Gate:** MIME, ≤ 5 MB, magic bytes, ≥ 256×256 dims, 1 face, pose ≤ 18°, lighting bounds.
2. **Computer Vision (MediaPipe WASM):** 478 landmarks → 4 scale-invariant ratios → geometric face shape + confidence + disclaimer.
3. **Multimodal Analysis (Gemini Flash):** Strict Zod JSON separating `beardPresence` from `beardLength`/`beardCoverage` + hair texture/length/density.
4. **Deterministic Recommender + Grounded Explanations:** 30% Face + 25% Texture + 20% Length/Density + 15% Maintenance + 10% Vibe/Beard Pairing; LLM strictly bound to catalogue slugs (cannot hallucinate styles) with deterministic fallback.
5. **Swappable Virtual Try-On (`TryOnProvider`):** Instant MediaPipe hair-mask recoloring + Cloudflare Workers AI SD 1.5 inpainting (Zero Data Retention).

## Slide 6 — Database Design (MongoDB Atlas + Mongoose)
- 10 normalized collections: `users`, `user_preferences`, `analysis_sessions`, `face_analyses`, `hair_analyses`, `styles` (22 curated Men's/Women's/Beard styles), `recommendations`, `tryon_jobs`, `saved_styles`, `feedback`.
- Serverless connection pooling (`global._mongooseCache`) + `{ userId: 1, createdAt: -1 }` indexes.
- Strict `userId` scoping on every private query (IDOR-safe) + cascading deletion across MongoDB and Cloudinary.

## Slide 7 — Key Features Showcase
- *(Show live screenshots from production Vercel URL on mobile 360 px & desktop:)*
  1. Landing Page & Dashboard with Daily Quota
  2. Face/Hair Analysis & User Correction Gate
  3. Ranked Recommendations + Coordinated Beard Pairing
  4. Virtual Try-On Before/After Slider
  5. Mobile Barber & Salon Reference Card

## Slide 8 — Security & Privacy Engineering
- Auth.js v5 HTTP-only sessions (`trustHost: true`), `bcryptjs` (cost 10), Zod validation on every input & AI output.
- Magic-byte & dimension upload validation (rejects renamed PDFs/corrupted files).
- Per-user daily quotas (`10` analyses/day, `5` try-ons/day) + IP registration throttle.
- Explicit photo consent, zero model training on user photos, single-photo & full-account cascading deletion.

## Slide 9 — Testing & Verification Summary
- **Unit & QA Suites:** `7/7` vision/validation unit tests + recommendation, anti-hallucination, try-on fallback, and static security checks passed.
- **Build & Type Safety:** `tsc --noEmit` (0 errors), `next build` (26/26 routes, 106–120 kB First Load JS).
- **Live Server Checks:** Public routes `200`, unauthenticated private APIs `401`.
- `[Insert live 5-user testing highlights once completed on Vercel]`

## Slide 10 — AI Evaluation Results (Honest & Measured)
- **Controlled 30-Case Geometric Benchmark:**
  - **Top-1 Accuracy:** `80.0% (24/30)` · **Top-2 Accuracy:** `96.7% (29/30)`
  - **Macro Precision:** `80.8%` · **Macro Recall:** `80.0%` · **Macro F1:** `79.9%`
- **Honest Failure Analysis:** Heavy beards (`EV-05`) and bangs (`EV-20`) shift jaw/forehead ratios → validates our mandatory User Correction Gate.
- `[Insert live 20–50 real-photo v1 vs v2 prompt results once executed]`

## Slide 11 — Known Limitations
- Landmark ratios are geometric estimates, not universal face-shape labels; borderline softmax calibration (`BUG-04`) is tracked for tuning.
- Free-tier SD 1.5 inpainting is an AI simulation and does not guarantee 100% photorealistic identity preservation.
- Free-tier daily quotas enforce strict per-user caps.

## Slide 12 — Future Development & Commercial Potential
- Calibrate face-shape confidence on consented real photos & benchmark optional Level 4 ONNX classifier.
- Upgrade try-on provider behind `TryOnProvider` interface to higher-fidelity models when funded.
- Add B2B Barber/Salon Pro dashboard, PDF/PNG card export, PWA offline support, and bilingual (English/Urdu) barber terminology.
