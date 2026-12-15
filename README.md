# StyleSense AI

**Tagline:** *Your Face. Your Style. Your Confidence.*

An AI-assisted personal hairstyle, beard, and grooming recommendation platform built with Next.js App Router, React, TypeScript, Tailwind CSS, MongoDB Atlas, Mongoose, Auth.js v5, Zod, and browser-side MediaPipe WebAssembly.

> **Guidance Disclaimer:** StyleSense AI provides grooming guidance, geometric facial-proportion estimates, and visual previews—not guaranteed predictions of personal appearance.
>
> **Budget Note:** Designed for zero-budget academic development using available free tiers and open-source technologies, subject to their usage limits, service terms, and availability.

---

## 1. Project Overview

StyleSense AI helps men and women select hairstyles and beard styles suited to their facial proportions, hair characteristics, and daily maintenance preferences—then turns that decision into a structured, print/copy-ready **Barber & Salon Reference Card**.

## 2. Main Features

- **Public Website:** Landing page, About, functional Contact form (persisted in MongoDB), Privacy Policy, and editable Terms & Conditions.
- **Authentication & Onboarding:** Registration, Login, Logout, bcryptjs password hashing, Auth.js v5 sessions, server-side ownership enforcement, skippable non-gender-assuming onboarding, and cascading account deletion.
- **Privacy-First Facial Analysis:** Upload or device-camera capture (JPG/PNG/WebP, max 4 MB), automatic EXIF/GPS stripping via canvas re-encoding, 4-part granular consent (storage, external preview, and academic evaluation are optional), and browser-side MediaPipe 478-landmark detection + sharpness/pose/lighting quality gates.
- **Transparent Geometric Face-Shape Estimation:** Classifies Oval, Round, Square, Oblong, Heart, Diamond, or `inconclusive` with heuristic analysis-quality indicators and manual user override.
- **Hair & Beard Recommendation Engine:** 27 curated styles (8 men's hairstyles, 8 women's hairstyles, 11 beard styles covering Clean Shave, Light Stubble, Heavy Stubble, Short Boxed, Full Beard, Goatee, Van Dyke, Circle Beard, Balbo, Extended Goatee, and Corporate Trim) ranked by a transparent 5-factor formula (Face 30%, Texture 25%, Length & Density 20%, Maintenance 15%, Style Vibe 10%) with side-by-side comparison.
- **Provider-Independent Virtual Try-On:** Instant browser-based MediaPipe hair-colour preview (with before/after slider, intensity control, Reset, and Download) plus an experimental `CloudflareFlux2Klein4BProvider` behind `TryOnProvider` (disabled by default; deprecated SD 1.5 removed).
- **Barber & Salon Reference Cards:** Copyable plain-text instructions, Print/PDF layout, and persistent database storage (`POST /api/barber-cards`).
- **Protected Admin Console:** Server-side `role === "admin"` catalogue CRUD and Feedback/Contact inbox review.

## 3. Technology Stack

| Layer | Technology | Status / Notes |
|---|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Lucide React | Implemented & Verified |
| Backend | Node.js Next.js Route Handlers, Zod | Implemented & Verified |
| Database | MongoDB Atlas (M0 Free Tier) + Mongoose | Implemented (requires `MONGODB_URI`) |
| Authentication | Auth.js v5 (`next-auth`) + `bcryptjs` | Implemented (requires `AUTH_SECRET`) |
| Rate Limiting | Persistent MongoDB TTL `RateLimit` collection + per-user `dailyQuota` | Serverless-safe (no in-memory Map) |
| Computer Vision | `@mediapipe/tasks-vision` (Apache 2.0, browser WASM) | Implemented |
| Image Storage | Cloudinary (optional per user storage consent) | Implemented (requires `CLOUDINARY_*`) |
| Optional Text AI | Google Gemini API (strictly text-only grounded explanations; zero photos sent) | Optional with deterministic fallback |
| Experimental Try-On | Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b` (Apache 2.0) | Disabled by default (`ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`) |

## 4. Prerequisites

- Node.js 20+ (verified on Node `v26.13.1`, npm `11.20.0`)
- MongoDB Atlas M0 cluster (or local MongoDB instance)
- Optional: Cloudinary free account (for optional portrait storage)
- Optional: Google Gemini API key (for optional text-only explanation phrasing)

## 5. Installation

```bash
git clone <your-repository-url>
cd StyleSense-AI
npm install
```

## 6. Environment Configuration

Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Required for database-backed runtime:
- `MONGODB_URI`
- `AUTH_SECRET` (generate with `openssl rand -base64 32`)
- `AUTH_URL=http://localhost:3000`
- `AUTH_TRUST_HOST=true`

Required for Vercel Cron deletion retry worker:
- `CRON_SECRET`

Optional / Feature-specific:
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional private `authenticated` image storage)
- `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.0-flash` (optional text-only explanations; no user photos sent)
- `ENABLE_EXPERIMENTAL_FLUX2_TRYON=false`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` (experimental generative try-on; disabled by default)
- `DAILY_COLOR_PREVIEW_SAVE_LIMIT=15` (daily cap for cloud-saving browser colour previews)

## 7. Database Setup

Seed the 27-style Hairstyle & Beard catalogue into MongoDB once `MONGODB_URI` is set:

```bash
npx tsx scripts/seed-styles.ts
```

To promote an account to administrator, update the user's `role` field directly in MongoDB (`{ role: "admin" }`). Users cannot elevate their role via registration or frontend requests.

## 8. Local Development

```bash
npm run dev
```

Visit `http://localhost:3000`.

## 9. Testing

```bash
# ESLint check
npm run lint

# TypeScript strict check
npm run typecheck

# Unit tests (image magic bytes, dimensions, face quality, geometric classifier, Zod)
npm run test:ai-vision

# Manually constructed 30-case geometric fixture + recommendation + static security audit
npm run test:qa

# Security, consent, quota, deletion worker, cron auth, and health readiness tests
npm run test:security

# Live HTTP integration smoke tests (against running production server on port 3099)
npm run test:smoke
```

## 10. Production Build

```bash
npm run build
npm run start
```

## 11. Deployment

See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for Vercel Hobby academic deployment steps, privacy/AI-training opt-out checks, and commercial migration requirements.

## 12. Known Limitations

See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) for full details on 2D facial measurement uncertainty, hair/beard photograph limits, optional external provider dependencies, and academic vs. commercial hosting restrictions.

---

### Additional Documentation
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- [docs/AI_PIPELINE.md](docs/AI_PIPELINE.md)
- [docs/PRIVACY_AND_SECURITY.md](docs/PRIVACY_AND_SECURITY.md)
- [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md)
- [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)
- [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md)
- [docs/TECHNICAL_DECISIONS.md](docs/TECHNICAL_DECISIONS.md)
