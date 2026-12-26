# StyleSense AI

> **Your Face. Your Style. Your Confidence.**  
> For young adults who struggle to choose flattering hairstyles or beard styles and communicate specifications to their barber or stylist, **StyleSense AI** is a privacy-first Next.js full-stack platform combining on-device MediaPipe facial analysis, weighted recommendations, instant browser hair-colour tint previews, and editable/printable Barber Reference Cards.

- **Live Production URL:** [https://stylesense-ai-redesign.vercel.app/](https://stylesense-ai-redesign.vercel.app/)
- **Evaluator Demo Account (Non-Admin, Populated Sample Data):**
  - **Email:** `evaluator@stylesense.demo`
  - **Password:** `StyleSenseEval!2026`

> **Guidance & Zero-Budget Note:** StyleSense AI provides grooming guidance, geometric proportion estimates, and colour-tint previews—not guaranteed aesthetic predictions. Designed for zero-budget academic development using open-source tools and free tiers subject to provider quotas and terms.

---

## Screenshots (Captured from Live Deployment)

| Desktop Landing (`1440×900`) | Mobile Responsive (`390×844`) |
| :---: | :---: |
| ![Landing Desktop](docs/screenshots/landing-desktop.png) | ![Landing Mobile](docs/screenshots/landing-mobile.png) |

| Dashboard Analytics & Barber Cards | Personalized Recommendations & Feedback | Hairstyles Catalogue (`31` Curated Styles) |
| :---: | :---: | :---: |
| ![Dashboard Analytics](docs/screenshots/dashboard-charts-desktop.png) | ![Recommendations & Feedback](docs/screenshots/recommendations-desktop.png) | ![Hairstyle Catalogue](docs/screenshots/catalogue-hairstyles-desktop.png) |

---

## 1. Problem, Target Users & MoSCoW Scope

- **Problem:** Clients frequently pick styles based on mismatched celebrity photos, waste money on unsuitable cuts, and struggle to describe guard numbers, taper heights, and necklines at the salon.
- **Target Users:** Men and women seeking tailored haircut/beard guidance before visiting a barber or salon, and stylists needing structured reference specifications.
- **Must Have (Live):** Registration/Login/Logout (`bcryptjs` + Auth.js v5), granular opt-in consent, `<= 1280px` EXIF-stripped image upload, MediaPipe 478-landmark validation & `< 60%` retake prompt, user trait confirmation gate, 31-style Men's/Women's/Unisex/Beard catalogue, 5-factor weighted recommender with grounded explanations/fallback, Barber Reference Cards (full CRUD, single-page `@media print`, public read-only `/card/[shareToken]` + QR SVG), searchable/filterable paginated History, persisted `"Was this accurate?"` feedback, Dashboard SVG analytics, and persistent MongoDB TTL rate limiting.
- **Enterprise v2 Capabilities (Live):** Grounded **AI Stylist Assistant** (`/assistant` + slide-over drawer via Cloudflare Workers AI `@cf/meta/llama-3.1-8b-instruct-fast`, Gemini/OpenAI optional adapters, and deterministic fallback), **Daily Grooming Routine & Next Trim Countdown** (`/routine`), **Style & Beard Try-On Lookbook** (`/tryon/[analysisId]`, `/saved#lookbook`, cached on-device MediaPipe tinting), **Unisex Catalogue Focus** (`mens` / `womens` / `all`), **Command Palette** (`Ctrl/Cmd+K`), offline retry banner, error boundaries, and PWA `manifest.webmanifest`.
- **Stylist AI v3 Commercial Studio (Live — `v3.0-final` / `v3.1-final`):** Full Style Decision Engine (hair size/length, silhouette/fade, beard & mustache pairing, hair color tone, 4 feature-linked *"Why This Suits You"* reasons with honest low-texture adaptation), **"How to Enhance Your Facial Features"** dark-editorial coach panel, **Step-by-Step Barber Execution Blueprint** (clipper guard progression, top scissor technique, hairline/nape/beard/mustache trims, **"Read This to Your Barber"** chair script, mirrored on zero-PII public `/card/[shareToken]`), live **Cloudflare FLUX.2 Klein 4B Look A vs. Look B Virtual Try-On Studio** (`Original vs Look A`, `Original vs Look B`, `Look A vs Look B`, Lookbook save, clearly labeled MediaPipe fallback when disabled), **Interactive Multi-Turn AI Stylist** (6-turn memory, face-ratio & blueprint grounding, 1-click **"Apply to Barber Card"** & **"Preview This Look in Try-On"**), and `v3.1` vision accuracy upgrades (`±12°` pose/lighting/framing quality gate, multi-frame camera averaging, 5-feature Gaussian soft probability classifier).
- **Celebrity Lookbook & Multi-Reference Face-Match Studio (Live — `v4.0-final`):** Dedicated `/celebrities` studio & `GET /api/celebrities` API featuring **20 curated global & South Asian style icons** covering all 6 face shapes & `mens`/`womens` categories, locally cached Wikimedia Commons CC-licensed portraits (`public/celebrities/` with mandatory attribution metadata), personalized Face-Shape Match Scoring (`"Matched to Your Face Shape"` hero strip + `"Celebrities With Your Face Shape"` strip on `/analyze/[id]/recommendations`), expandable **Step-by-Step Barber Cutting Guides** with 1-click **Save / Print / Zero-PII QR-Share Celebrity Barber Card**, and **Multi-Reference Cloudflare FLUX.2 Klein 4B Try-On** (`/tryon/[analysisId]?celebrity=<slug>`) sending `input_image_0` (user portrait) + `input_image_1` (celebrity portrait) for identity-preserving hair/beard transfer.
- **Brand, Theme & Editorial Studio Polish (Live — `v4.1-final`):** Zero-FOUC **Light / Dark / System** theme system (`ThemeProvider`, `public/theme-init.js` via `next/script` `beforeInteractive`, visual preview selector in `/settings`, quick Sun/Moon toggle in `PublicHeader` & `AppShell`, WCAG AA >= 4.5:1 contrast across all dark surfaces), upgraded luxury editorial Landing Page (`/`) showcasing all 5 flagship pillars, 2-column split-screen Auth pages (`/login`, `/register`, `/signup`), and tasteful creator attribution (**Syed Faran Ali**, Department of Intelligent Systems, The University of Lahore) across `/`, `/login`, `/register`, and `/settings` (strictly omitted from zero-PII public `/card/[shareToken]`).
- **RBAC Enterprise Admin Console (Live — `v4.2-final`):** Role-based access control (`role: "user" | "admin"`, `status: "active" | "suspended"`, live DB verification in `lib/admin-auth.ts`, server-side `/admin/layout.tsx` guard, admin-only sidebar & `Ctrl+K` navigation, env-only `npm run seed:admin` bootstrap) powering 5 governance modules: **Overview & Live Telemetry (`/admin`)**, **Live System Config & Dynamic Daily Quotas (`/admin/config` + `models/SystemConfig.ts` + non-blocking `MaintenanceBanner`)**, **Style (31) & Celebrity (20) CMS (`/admin/catalogue`)**, **User Governance & Zero-PII QR Moderation (`/admin/users` with self-demotion & last-admin lock protection)**, and **Immutable Admin Audit Log (`/admin/audit` + `models/AdminAuditLog.ts`)**.
- **Dual-Mode Auto AI + Manual Live Try-On Studio (Live — `v4.3-final`):** Post-analysis Dual-Mode switcher on `/analyze/[id]/recommendations` & `/tryon/[analysisId]` (**Automatic AI Mode — Auto-Predict & Apply Look A** vs. **Manual Custom Studio — Mix & Test Look B**), searchable/filterable haircut selector, dedicated **Mustache Style** selector (*Clean-Shaven, Natural Chevron, Tapered Pencil, Blended Full, Short Boxed Stubble, Handlebar, Anchor*), real-time **Manual Fit Score & Advisory Badge** across all 6 face shapes (`evaluateManualComboFit`), client-side **Instant Live On-Face Mirror** (Portrait + optional live webcam via MediaPipe 478 landmarks, `0` quota), **Auto AI Best (Look A) vs. My Manual Pick (Look B)** split slider & dual cards, and 1-click **"Select This as My Final Look"** saving to Lookbook + full **Barber Execution Blueprint & Zero-PII QR Barber Card**.
- **Enterprise Admin Command Center (Live — `v4.4-final`):** 7-section RBAC operations suite (`/admin`, `/admin/health`, `/admin/users`, `/admin/catalogue`, `/admin/moderation`, `/admin/config`, `/admin/audit`) featuring **7D/30D/90D/All Time** MongoDB aggregation analytics with interactive SVG charts (Usage Trend, Face Shape & Try-On Mode Mix, AI Quality & Fallback Split), on-demand **Live Diagnostics Probes** + MongoDB `RateLimit` bucket pressure monitor (`Clear Stuck Bucket`), **User Inspector Drawer** (today's Try-On/Stylist quotas, `Reset Quota`, `Revoke All QR`, CSV export), full **Catalogue CMS** + JSON backup, dedicated **Public QR Moderation Queue**, `allowNewRegistrations` & banner severity controls + `Reset to Safe Defaults`, and filterable **Immutable Audit Log** with 1-click CSV & JSON compliance exports.
- **Pakistan Online Salon Directory & Direct Booking Bridge (Live — `v4.5-final`):** Verified `/salons` directory (`models/SalonPartner.ts`, **18 HTTP-200 verified Pakistani salons & booking marketplaces** across Lahore, Islamabad, Rawalpindi, Karachi, Faisalabad, Multan & Nationwide) with city/category/booking-method/PKR-tier/specialty filters, authenticated **StyleSense Blueprint Handoff** (auto-copies `"Read This to Your Barber"` script + Zero-PII QR link or launches pre-filled WhatsApp booking), anonymized outbound click tracking (`POST /api/salons/[id]/track-click`), inline **"Book This Look at a Pakistan Salon →"** links inside Recommendations, Try-On Studio & Barber Cards, rate-limited **"List Your Salon in Pakistan"** partner onboarding (`POST /api/salons/apply`), and full **Admin Pakistan Salons CMS** (`/admin/salons` + live URL verifier + `enableSalonDirectory` toggle).

---

## 2. Technology Stack & System Architecture

| Layer | Technology | Notes |
|---|---|---|
| Frontend & PWA | Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Lucide React | Responsive mobile-first (`360px+`), custom SVG charts, `manifest.webmanifest` |
| Backend & Validation | Node.js Next.js Route Handlers, Zod | Server-side auth, ownership checks, rate limits, schema validation |
| Database | MongoDB Atlas M0 + Mongoose (`lib/db.ts` connection cache) | Least-privilege `readWrite@stylesense` DB user, `{ userId, createdAt }` compound indexes |
| Authentication | Auth.js v5 (`next-auth`) + `bcryptjs` | JWT sessions (`trustHost: true`), IP + email credential throttling |
| Computer Vision | `@mediapipe/tasks-vision` (Apache 2.0, browser WASM) | Face Detector, 478 Landmarker, cached Hair Segmenter (`hair_segmenter.tflite`) |
| LLM & Prompts | `lib/ai.ts` + versioned `lib/prompts.ts` (`rec-explain-v1.1`, `tryon-identity-v2.0`, `stylist-chat-v2.0`) | Cloudflare Workers AI `@cf/meta/llama-3.1-8b-instruct-fast` (multi-turn text) & `@cf/black-forest-labs/flux-2-klein-4b` (explicitly consented try-on), optional Gemini/OpenAI text-only, Zod verification + deterministic fallback |
| Hosting | Vercel (`stylesense-ai`, Production `main` at `v4.5-final`) | Automated CI builds, live Cloudflare Workers AI env active, cron cleanup route (`/api/internal/process-deletions`) |

```mermaid
flowchart LR
    Browser["User Browser<br/>Next.js UI + MediaPipe WASM + Canvas EXIF/Tint"]
    Backend["Vercel Next.js Node.js API<br/>Auth.js v5 + Zod + 5-Factor Engine + lib/ai.ts"]
    DB["MongoDB Atlas M0<br/>(readWrite@stylesense)"]
    LLM["Optional Text-Only Gemini API<br/>(No Raw Photos Sent)"]

    Browser -- "HTTPS + Ratios / EXIF-Stripped File" --> Backend
    Backend -- "Cached Mongoose" --> DB
    Backend -. "Grounded Candidate Slugs + History Context" .-> LLM
```

---

## 3. AI Pipeline & Evaluation Summary

1. **7-Step Pipeline:** Input (`processForAnalysis` consent) -> Validate (MIME, magic bytes, dimensions, pose/blur/brightness, Auth & quota) -> Prepare (`<= 1280px` EXIF strip + user preferences + prior session `historySummary`) -> AI Model (MediaPipe + 5-factor ranker + `lib/ai.ts`) -> Verify (`GroundedExplanationsSchema` + `allowedSlugs` + 1 strict retry + deterministic fallback; `< 60%` retake CTA) -> Store (`FaceAnalysis`, `HairAnalysis`, `Recommendation` with `modelVersion`) -> Present (styled UI + Barber Card + persisted `"Was this accurate?"` feedback).
2. **Evaluation Results (`npm run test:qa`, `v3.1-final`):**
   - 30-case synthetic geometric benchmark (standardized 5-feature Gaussian probability classifier): **90.0% Top-1 (27/30)**, **100.0% Top-2 (30/30)**, **90.0% Macro F1** (up from 73.3% / 90.0% / 78.5% baseline), paired with pre-scan `±12°` pose/distance/lighting warnings, 6-frame live camera landmark averaging, borderline primary/secondary shape blending (`< 72%`), and bounded `±3 pt` anonymized feedback calibration.
   - Single exploratory real-portrait validation improved Hair Segmenter mask caching, smoothstep skin-edge anti-bleed, and dark-hair luminance lifting.

Full engineering documentation lives in:
- [System Design Specification](docs/system-design.md)
- [AI Pipeline & Evaluation](docs/ai-evaluation.md)
- [Testing, QA & Lighthouse Report](docs/testing-report.md)
- [Final Report, Demo Script & Viva Guide](docs/report-and-submission-pack.md)

---

## 4. Local Setup & Verification

```bash
git clone https://github.com/Faran70177784/StyleSense-AI.git
cd StyleSense-AI
npm install
cp .env.example .env.local   # Configure MONGODB_URI, AUTH_SECRET, CRON_SECRET, etc.
npx tsx scripts/seed-styles.ts
npm run dev
```

Verify locally with:

```bash
npm run lint
npm run typecheck
npm run test:assistant
npm run test:tryon
npm run test:ai-vision
npm run test:qa
npm run test:security
npm run test:mongodb
npm run build
```

---

## 5. Credits, Licenses & AI-Tool Declaration

- **MediaPipe Tasks Vision** (Google LLC, Apache 2.0 License) — face detection, 478 facial landmarks, hair segmentation (`hair_segmenter.tflite`).
- **Open-Source Stack:** Next.js, React, Tailwind CSS, Mongoose, Auth.js, Zod, Lucide Icons (MIT / Apache 2.0).
- **Dataset References:** Documented ethically in `docs/research/dataset-research.md`; biased/small external datasets were excluded from training in favor of transparent geometric evaluation and consented fixtures.
- **AI Coding Tool Usage Declaration:** AI coding assistance (Antigravity) was used to accelerate scaffolding, TypeScript refactoring, QA test authoring, and documentation formatting. All architecture decisions, prompts, security controls, and live verification steps were reviewed, tested, and verified directly by the project owner.
