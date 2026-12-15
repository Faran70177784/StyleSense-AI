# StyleSense AI — System Architecture

## 1. High-Level Architecture

StyleSense AI is a modular full-stack Next.js 15 (App Router) + Node.js application following a strict separation between browser-side computer vision, server-side validation/persistence, and optional external AI services.

```
[ Browser Client (React 19 + Tailwind CSS v4) ]
  ├── Public Pages (/, /about, /contact, /privacy, /terms, /catalogue/*)
  ├── Auth Pages (/login, /register)
  ├── Protected App (/dashboard, /onboarding, /analyze, /tryon, /saved, /history, /settings, /admin)
  └── Local MediaPipe WASM (@mediapipe/tasks-vision, Apache 2.0)
        ├── FaceLandmarker (478 landmarks + pose matrix)
        ├── ImageSegmenter (hair_segmenter.tflite)
        └── Canvas EXIF Stripping + Hair Colour Recolouring

                │ HTTPS (JSON / FormData — client metrics treated as UNTRUSTED)
                ▼

[ Next.js Node.js Backend (App Router Route Handlers + Edge Middleware) ]
  ├── Middleware: Cookie-gated redirect for protected routes
  ├── Auth.js v5 + bcryptjs: Session verification (ProtectedLayout + API), fail-closed login limit & role checks
  ├── Zod Validation: All request bodies, file magic bytes, dimensions, AI outputs
  ├── Persistent Rate Limiter & Quotas: MongoDB TTL RateLimit (analysis 10/d, colour save 15/d, FLUX 5/d)
  ├── Geometric Face-Shape Engine (lib/face-shape.ts)
  ├── 5-Factor Weighted Recommender (lib/recommender.ts) + exact session processing consent gate
  ├── Optional Text-Only Explanation Service (lib/ai.ts — NO user photos sent)
  ├── Provider-Independent TryOnProvider (lib/tryon-provider.ts — FLUX.2 disabled by default)
  ├── Lease-Locked Deletion Retry Worker (GET/POST /api/internal/process-deletions + vercel.json 0 3 * * *)
  └── Liveness (/api/health/live) & Readiness (/api/health) Endpoints

                │
                ▼

[ External / Persistent Infrastructure ]
  ├── MongoDB Atlas (Mongoose models, 15 collections incl. PendingDeletion)
  └── Cloudinary (Optional authenticated private portrait & preview delivery via /api/images/[kind]/[id])
```

## 2. Core Architectural Principles

1. **Zero Client Secrets:** Database URIs, Auth secrets, Cloudinary keys, and optional AI keys exist exclusively in server-side environment variables.
2. **Untrusted Client Data:** Browser-computed landmarks, ratios, and quality metrics are strictly re-validated with Zod bounds and quality gates on the server (`POST /api/analysis/face`).
3. **Graceful Degradation:** Every optional external service (Gemini text explanations, Cloudinary storage when user opts out, experimental FLUX.2 try-on) degrades cleanly without breaking core recommendations or Barber Reference Cards.
4. **Serverless-Safe State:** Rate limiting uses a MongoDB TTL-indexed `RateLimit` collection instead of in-memory `Map` counters.
