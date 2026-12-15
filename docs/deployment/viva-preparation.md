# StyleSense AI — Technical Viva Preparation Guide

> **Purpose:** Prepare every team member to explain, trace, and modify any part of the StyleSense AI codebase during the technical viva (University Guide Section 16.4 & Section 19).

---

## 1. Frontend (Next.js App Router, React, TypeScript, Tailwind)

**Q1: Why did you choose Next.js App Router (Path A) over a separate React + Express app (Path B)?**  
**A:** Path A keeps our React UI and Node.js API Route Handlers in one TypeScript codebase, deploys natively to Vercel with zero CORS configuration, shares Zod schemas/types cleanly between frontend and backend, and gives automatic Preview URLs for every Git branch.

**Q2: How do you ensure responsive design on a 360 px phone and desktop?**  
**A:** Our authenticated shell (`components/layout/AppShell.tsx`) uses a mobile-first layout with a fixed 5-tab bottom navigation bar on `< 1024 px` screens and transitions to a 240 px left sidebar on `lg:` desktop screens. Cards and forms stack vertically on mobile and expand into 2- and 3-column CSS grids on larger viewports.

---

## 2. Backend (Node.js Route Handlers & Architecture)

**Q3: Walk me through what happens, from click to database, when a user runs the main AI feature.**  
**A:**
1. On `/analyze`, the user checks explicit photo consent and selects a photo (`JPG`/`PNG`/`WebP`, `≤ 5 MB`).
2. `lib/mediapipe-client.ts` runs MediaPipe Face Landmarker (478 landmarks) + Hair Segmenter in browser WASM and checks pose, lighting, and single-face quality.
3. The browser compresses the image to `≤ 1280 px` and posts it to `POST /api/uploads`, which validates auth, consent, MIME, size, magic bytes, and `≥ 256×256` dimensions, uploads to Cloudinary, and creates an `AnalysisSession` in MongoDB.
4. `POST /api/analysis/face` validates landmarks with Zod, computes geometric face-shape ratios + confidence in `lib/face-shape.ts`, and saves `FaceAnalysis`.
5. `POST /api/analysis/hair` checks the user's daily quota (`10/day`), calls Gemini Flash via `lib/ai.ts`, verifies JSON against `HairBeardAIOutputSchema` (with 1 retry), and stores `HairAnalysis`.
6. On `/analyze/[id]`, the user confirms/adjusts uncertain traits (`PATCH /api/analysis/[id]`), then `/analyze/[id]/recommendations` calls `POST /api/recommendations` and `POST /api/recommendations/beards` to run `lib/recommender.ts`, generate grounded explanations, and persist `Recommendation`.

---

## 3. Database (MongoDB Atlas + Mongoose)

**Q4: Why did you choose MongoDB Atlas over PostgreSQL, and how do you prevent connection exhaustion on Vercel?**  
**A:** StyleSense AI stores rich, nested AI outputs (landmark ratios, score breakdowns, barber specs, user-confirmed overrides) that map naturally to MongoDB documents, and Atlas M0 gives 512 MB free. Because Vercel runs serverless functions, `lib/db.ts` caches the Mongoose connection in `global._mongooseCache` with `bufferCommands: false` so warm invocations reuse one connection pool instead of opening new connections on every request.

**Q5: How do you optimize History and Dashboard queries?**  
**A:** `AnalysisSession` has a compound index `{ userId: 1, createdAt: -1 }`, stores denormalized `confirmedFaceShape` and `topStyleName` fields for fast search/filtering, and `GET /api/history` paginates results (`skip`/`limit`) in parallel with dashboard counts via `Promise.all`.

---

## 4. Authentication & Authorization

**Q6: How are passwords and sessions secured, and where do you prevent User B from viewing User A's data?**  
**A:** Passwords are hashed with `bcryptjs` (cost 10) in `app/api/auth/register/route.ts` and `passwordHash` has `select: false` on the Mongoose schema. Auth.js v5 (`lib/auth.ts`) issues signed, HTTP-only JWT session cookies with `trustHost: true` for Vercel. Every private API route calls `getCurrentUser()` and scopes every MongoDB query with `{ _id: id, userId: authUser.id }` (returning `404` on mismatch so User B cannot probe User A's IDs).

---

## 5. Computer Vision (MediaPipe & Face-Shape Estimation)

**Q7: Why didn't you train a face-shape CNN on `niten19/face-shape-dataset`?**  
**A:** Our Phase 1 dataset audit verified that `niten19/face-shape-dataset` contains **100% female celebrities (0% male faces)**, and `UniqueData/facial-hair-classification-dataset` has only **44 sample images** under a commercial preview restriction. Training on those would create severe gender bias. Using Apache 2.0 MediaPipe 478 landmarks + transparent geometric proportion ratios works across all genders at \$0 cost, and we explicitly tell users that ratios are an estimate—not a universal label—with a User Correction Gate.

---

## 6. AI Recommendations & Grounded LLM Explanations

**Q8: How do you prevent the LLM from hallucinating fake hairstyles, and what happens if Gemini is down?**  
**A:** Ranking is performed deterministically in `lib/recommender.ts` over our curated 22-style MongoDB catalogue (30% face shape, 25% texture, 20% length/density, 15% maintenance, 10% vibe/beard pairing). `generateGroundedStyleExplanations()` in `lib/ai.ts` passes only those pre-ranked slugs to Gemini, validates JSON with `GroundedExplanationsSchema` (Zod), and filters out any slug not in `allowedSlugs`. If Gemini times out, fails JSON parsing, or hits quota (`429`), the route automatically falls back to deterministic multi-factor reasoning and tags `explanationSource: "deterministic_fallback"`.

---

## 7. Generative AI (Virtual Try-On)

**Q9: Why did you put Virtual Try-On behind a `TryOnProvider` interface, and why Cloudflare Workers AI instead of Gemini image generation?**  
**A:** During Phase 1 we verified that native Gemini/Imagen image output requires paid billing (returns `429` on free tier). Cloudflare Workers AI (`@cf/runwayml/stable-diffusion-v1-5-inpainting`) provides **10,000 free Neurons/day** with a hard cap and **Zero Data Retention**, while MediaPipe hair masks give instant, zero-cost, 100% identity-preserving hair-colour previews. Wrapping inpainting behind `TryOnProvider` (`lib/tryon-provider.ts`) lets us swap in higher-fidelity models later without touching routes or UI.

---

## 8. Security & Privacy

**Q10: How do you protect against malicious file uploads and secret leaks?**  
**A:** `app/api/uploads/route.ts` enforces explicit consent, MIME allowlist (`JPG`/`PNG`/`WebP`), 5 MB size cap, **magic-byte header verification** (rejecting renamed PDFs/SVGs/executables), and pure-Buffer **dimension validation (`≥ 256×256`)** before uploading to Cloudinary. All API keys live strictly in server environment variables (never `NEXT_PUBLIC_*`, never committed to GitHub), and deleting a session or account cascades cleanly across MongoDB and Cloudinary.

---

## 9. Deployment & Testing

**Q11: How accurate is your AI feature, and how did you measure it?**  
**A:** On our controlled 30-case multi-condition geometric benchmark (`scripts/run-qa-evaluation.ts`), `estimateFaceShape()` achieved **80.0% Top-1 accuracy (24/30)**, **96.7% Top-2 accuracy (29/30)**, and **79.9% Macro F1**. All 6 misclassifications occurred on heavy beards, bangs, or borderline round/square ratios—which directly justifies our confidence threshold (`< 0.60`) and User Correction Gate. Real-photo (20–50 image) and 5-user live evaluations are structured in `docs/testing/ai-evaluation.md` for live Vercel verification.

**Q12: Which parts did you write with help from AI coding tools, and can you modify any line right now?**  
**A:** Declare honestly that Antigravity assisted with planning, documentation, scaffolding, and test authoring, while you reviewed, ran, and understand the modular structure (`app/api/*`, `lib/face-shape.ts`, `lib/recommender.ts`, `lib/ai.ts`, `lib/tryon-provider.ts`, `models/*`) and can live-edit, test, and push a change to `main` for automatic Vercel redeployment.
