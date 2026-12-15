# Phase 3 — System Architecture (Next.js Full-Stack — Path A)

> **Architectural Rule (University Guide Section 9.3):** The browser **never** communicates directly with private AI provider credentials, Cloudinary write secrets, or MongoDB credentials. Every protected operation, validation check, rate limit, database query, and external AI API call executes strictly inside the **Node.js backend** (Next.js App Router Route Handlers) deployed on **Vercel**.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Browser["User Browser (Mobile 360px / Laptop)"]
        UI["Next.js React UI\n(Tailwind + shadcn/ui)"]
        MP["MediaPipe WASM (Apache 2.0)\nFace Landmarker + Hair Segmenter"]
        CM["Client Image Compressor\n(<=1280px) & Colour Mask Preview"]
        UI --> MP
        UI --> CM
    end

    subgraph Vercel["Vercel — Next.js Full-Stack Server (Node.js)"]
        MW["Middleware / Auth.js v5\nSession Verification"]
        API["App Router API Handlers\n(/api/auth, /api/uploads, /api/analysis,\n/api/recommendations, /api/tryon, ...)"]
        ENG["Domain Services\n- Geometric Face-Shape Engine\n- Weighted Catalogue Recommender\n- Zod Validators & Rate Limiter"]
        AIGW["AI Provider Gateway\nlib/ai.ts + lib/prompts.ts\n(Retry + Zod Schema Verification)"]
        DBLIB["Serverless DB Cache\nlib/db.ts (global._mongoose)"]
        ENV["Vercel Environment Variables\n(Server-Only Secrets)"]

        MW --> API
        API --> ENG
        API --> AIGW
        API --> DBLIB
        ENV -.-> API
        ENV -.-> AIGW
        ENV -.-> DBLIB
    end

    subgraph External["Managed Cloud Services (Zero-Budget Free Tiers)"]
        MONGO[("MongoDB Atlas\n(Free M0 Cluster)")]
        CLOUD[("Cloudinary\n(Free Tier Image Storage)")]
        GEMINI["Google Gemini Flash API\n(Free Multimodal Vision + JSON)"]
        CF["Cloudflare Workers AI\n(SD 1.5 Inpainting — 10k Neurons/day,\nZero Data Retention)"]
    end

    UI -->|"HTTPS (HTTP-only Session Cookie)"| MW
    DBLIB --> MONGO
    API -->|"Signed Upload / Delete"| CLOUD
    AIGW -->|"Vision + Grounded JSON"| GEMINI
    AIGW -->|"Masked Inpainting"| CF
```

---

## 2. Responsibility Boundaries

| Layer | Runs Where | Responsibilities | Never Allowed Here |
| :--- | :--- | :--- | :--- |
| **Presentation & Client CV** | User Browser (React + WASM) | Responsive UI, consent checkbox, client-side image resize/compression (`≤ 1280 px`), MediaPipe Face Landmarker (478 landmarks) & Hair Segmenter mask extraction, instant deterministic hair-colour preview, before/after comparison slider. | Database URLs, API keys, trusting client inputs without server validation, bypassing rate limits. |
| **API & Security Boundary** | Vercel Node.js Route Handlers (`app/api/**`) | Session verification (`auth()`), `userId` ownership checks, Zod request validation, MIME/size validation, per-user daily AI quota enforcement, safe error mapping (no raw stack traces). | Exposing `passwordHash`, returning another user's records, synchronous long-blocking jobs beyond serverless timeout. |
| **Domain Logic** | Server Modules (`lib/face-shape.ts`, `lib/recommender.ts`) | Deterministic geometric face-shape classification + confidence scoring, weighted multi-factor hairstyle & beard ranking over curated catalogue, Barber Reference Card assembly. | Hardcoded secrets or unvalidated LLM prose driving core math. |
| **AI Provider Gateway** | Server Modules (`lib/ai.ts`, `lib/prompts.ts`) | Isolated external calls to Gemini Flash (multimodal hair/beard JSON + grounded explanations) and Cloudflare Workers AI (masked inpainting), strict `max_tokens`, timeouts, 1 JSON retry, Zod output parsing, and fallback handling. | Mixing provider SDK calls inside UI components or route handlers directly. |
| **Persistence & Media** | MongoDB Atlas + Cloudinary | Durable storage of users, preferences, analyses, recommendations, try-on jobs, saved styles, feedback, and resized/generated images (with signed cascading deletion). | Saving uploads to Vercel's ephemeral local filesystem. |

---

## 3. Target Repository & Application Folder Structure

*(To be scaffolded only after Phase 3 approval, when Phase 4 begins.)*

```text
StyleSense-AI/
├── app/
│   ├── layout.tsx                        # Root layout, fonts, Auth SessionProvider
│   ├── page.tsx                          # Public Landing Page
│   ├── privacy/page.tsx                  # Privacy & Photo Data Policy
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (protected)/
│   │   ├── layout.tsx                    # Protected shell (mobile bottom nav + desktop sidebar)
│   │   ├── dashboard/page.tsx
│   │   ├── analyze/
│   │   │   ├── page.tsx                  # Photo Upload + Consent + Client MediaPipe
│   │   │   └── [id]/
│   │   │       ├── page.tsx              # Face & Hair Analysis + User Correction Gate
│   │   │       └── recommendations/page.tsx # Ranked Styles + Beard Pairings + Barber Card
│   │   ├── tryon/[analysisId]/page.tsx   # Virtual Try-On + Before/After Slider
│   │   ├── catalogue/
│   │   │   ├── hairstyles/page.tsx       # Men's & Women's Hairstyle Catalogue
│   │   │   └── beards/page.tsx           # Beard Style Catalogue
│   │   ├── saved/page.tsx                # Saved Styles & Favourite Try-Ons
│   │   ├── history/page.tsx              # Paginated, Searchable Analysis History
│   │   └── settings/page.tsx             # Profile, Preferences, Photo & Account Deletion
│   └── api/
│       ├── auth/[...nextauth]/route.ts   # Auth.js v5 handler
│       ├── auth/register/route.ts        # Registration (Zod + bcryptjs)
│       ├── profile/route.ts              # GET/PATCH profile & preferences; DELETE account
│       ├── uploads/route.ts              # Validated Cloudinary upload & signed delete
│       ├── analysis/
│       │   ├── face/route.ts             # Store & score face landmarks/proportions
│       │   ├── hair/route.ts             # Gemini Flash multimodal hair/beard analysis
│       │   └── [id]/route.ts             # GET/PATCH (user corrections)/DELETE session
│       ├── recommendations/
│       │   ├── route.ts                  # Weighted hairstyle + LLM explanation + barber card
│       │   └── beards/route.ts           # Beard recommendations & hair+beard pairings
│       ├── catalogue/route.ts            # Search/filter curated hairstyles & beards
│       ├── tryon/
│       │   ├── route.ts                  # POST create try-on (colour save or Cloudflare inpaint)
│       │   └── [id]/route.ts             # PATCH favourite / DELETE try-on
│       ├── history/route.ts              # Paginated analysis history + dashboard stats
│       ├── saved/route.ts                # GET/POST/DELETE saved styles
│       └── feedback/route.ts             # POST "Was this accurate?" feedback
├── components/
│   ├── ui/                               # shadcn/ui primitives (Button, Card, Dialog, Slider...)
│   ├── layout/                           # Navbar, Sidebar, MobileBottomNav, QuotaBadge
│   ├── analyze/                          # PhotoUploader, MediaPipeRunner, CorrectionForm
│   ├── recommendations/                  # StyleCard, BeardPairingCard, BarberReferenceCard
│   ├── tryon/                            # ColourMaskCanvas, BeforeAfterSlider
│   └── dashboard/                        # StatsGrid, InsightsChart (Recharts), EmptyState
├── lib/
│   ├── db.ts                             # Cached Mongoose connection (global._mongoose)
│   ├── auth.ts                           # Auth.js v5 config & getCurrentUser() helper
│   ├── cloudinary.ts                     # Server-side Cloudinary upload & signed deletion
│   ├── ai.ts                             # ALL external AI calls (Gemini + Cloudflare Workers AI)
│   ├── prompts.ts                        # Versioned system prompts (role, rules, JSON shape)
│   ├── face-shape.ts                     # Deterministic geometric landmark ratio engine
│   ├── recommender.ts                    # Deterministic weighted multi-factor ranker
│   ├── rate-limit.ts                     # Per-user daily AI quota + login rate limiting
│   └── validators.ts                     # All Zod request & AI response schemas
├── models/                               # Mongoose schemas (10 domain models)
├── scripts/                              # Catalogue seed script (men's/women's/beard styles)
├── docs/                                 # Research, Planning, Design, Testing, Deployment
├── .env.example                          # Variable names only (committed)
├── .env.local                            # Real secrets (gitignored)
└── README.md
```

---

## 4. Serverless & Deployment Design (Vercel)

1. **Cached Database Connection (`lib/db.ts`):** Uses the `global._mongoose` singleton pattern (University Guide Section 11.6) with `bufferCommands: false` so warm Vercel serverless invocations reuse one MongoDB Atlas connection pool.
2. **Client-Side CV Offloading:** Running MediaPipe Face Landmarker and Hair Segmenter in the browser via WebAssembly eliminates heavy binary dependencies from Vercel serverless functions, keeps cold starts fast, and guarantees \$0 compute cost for computer vision.
3. **Request Body & Timeout Safety:** Images are compressed client-side to `≤ 1280 px` (and `512×512` for inpainting masks) so uploads stay well below Vercel's 4.5 MB body limit and external AI calls finish comfortably within serverless timeout bounds.
4. **Environment Separation:** `main` branch auto-deploys to Vercel Production; every feature branch (`feature/<name>`) receives an isolated Vercel Preview URL for testing before PR merge.
