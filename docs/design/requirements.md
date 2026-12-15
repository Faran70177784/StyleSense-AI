# Phase 3 — System Requirements & Access Control

> **Reference:** Aligned with the approved [Project Proposal](../planning/project-proposal.md) and **Section 9 (Stage 3 — Requirements and System Design)** of the *Semester Project Guide*.

---

## 1. Functional Requirements (FR)

### Module A — User Management & Authentication
- **FR-01:** Users can register with name, email, and password (minimum 8 characters), with server-side validation and duplicate-email rejection.
- **FR-02:** Passwords are hashed using `bcryptjs` (cost factor ≥ 10) before storage and are never logged or returned in API responses.
- **FR-03:** Users can log in and log out; authenticated sessions persist across page reloads via Auth.js (HTTP-only secure cookies).
- **FR-04:** Unauthenticated requests to protected pages redirect to `/login`; unauthenticated API calls return HTTP `401`.
- **FR-05:** Users can view and update their profile (display name) and styling preferences (grooming category: `men_hair_beard` | `women_hair`, hair goal, maintenance preference: `low` | `medium` | `high`, style vibe, beard preference).
- **FR-06:** Users can delete individual uploaded photographs/analyses and permanently delete their entire account (cascading deletion across MongoDB and Cloudinary).

### Module B — Consent, Photo Upload & AI Face Analysis
- **FR-07:** Users must explicitly accept a photo-processing consent checkbox before uploading or analysing a photograph; consent timestamp and version are recorded.
- **FR-08:** The system validates uploaded images both client-side and server-side (allowed MIME types: `image/jpeg`, `image/png`, `image/webp`; max size 5 MB; client-side resize/compression to ≤ 1280 px wide).
- **FR-09:** Client-side MediaPipe Face Landmarker detects whether exactly one clear, near-frontal face is present and checks brightness/resolution/head-pose before invoking server AI calls.
- **FR-10:** The system extracts 478 facial landmarks, computes normalized facial proportion ratios (length-to-width, forehead-to-jaw, cheekbone-to-jaw, chin taper), and estimates face shape (`Oval`, `Round`, `Square`, `Oblong`, `Heart`, `Diamond`) with a numerical confidence score (`0.00–1.00`).
- **FR-11:** If analysis confidence is `< 0.60` or features are occluded, the UI displays a clear warning and prompts the user to retake the photo or manually confirm/correct the face shape.

### Module C — Hair & Beard Analysis
- **FR-12:** Client-side MediaPipe Image Segmenter (`hair_segmenter.tflite`) generates a pixel-level hair segmentation mask and hair-region coverage metrics.
- **FR-13:** The Node.js backend invokes a multimodal Vision LLM (Gemini Flash free tier via `lib/ai.ts`) to estimate hair texture (`straight`, `wavy`, `curly`, `coily`), hair length (`short`, `medium`, `long`), hair density (`thin`, `medium`, `thick`), current hair colour, and beard presence/length/coverage—returning Zod-validated JSON with confidence scores.
- **FR-14:** Users can review and override any uncertain hair or beard attribute before generating recommendations; both original AI estimates and user-confirmed values are stored.

### Module D & E — Hairstyle & Beard Recommendations + Catalogues
- **FR-15:** The system maintains a curated, searchable catalogue of men's hairstyles (20–30 styles), women's hairstyles (20–30 styles), and beard styles (12–15 styles) with structured suitability metadata and barber specifications.
- **FR-16:** A deterministic weighted recommendation engine ranks styles using multiple criteria (confirmed face shape, hair texture, hair length, hair density, maintenance level, style vibe, and beard compatibility)—never face shape alone.
- **FR-17:** For men's profiles, the system recommends coordinated **hairstyle + beard combinations** with compatibility reasoning.
- **FR-18:** A grounded LLM call generates clear, structured, plain-language explanations for each top recommendation referencing the user's confirmed profile and catalogue attributes.

### Module F — AI Virtual Try-On & Before/After Comparison
- **FR-19:** Users can preview hair-colour transformations instantly via client-side MediaPipe hair-mask luminance-preserving recoloring.
- **FR-20:** Users can generate region-masked hairstyle and beard virtual try-on previews via the Node.js backend calling Cloudflare Workers AI (`@cf/runwayml/stable-diffusion-v1-5-inpainting`), keeping eyes/nose/expression unmasked.
- **FR-21:** Users can inspect virtual try-on results with an interactive **before-and-after comparison slider**, clearly labeled as an AI simulation (not a guaranteed salon outcome).
- **FR-22:** Users can save favourite virtual try-on previews and revisit their try-on history.

### Module G — Personal Dashboard, History, Saved Styles & Feedback
- **FR-23:** Users have a personal dashboard displaying summary insights (total analyses, most frequent detected face shape, saved styles count, favourite try-ons, recent activity, and charts).
- **FR-24:** Users can view, search, filter, and paginate their complete analysis history and delete past records.
- **FR-25:** Users can bookmark/unbookmark hairstyles, beard styles, and try-on previews into **Saved Styles** (full CRUD).
- **FR-26:** Users can submit **"Was this accurate?"** feedback (`wasAccurate: boolean` + optional comment) on any analysis or recommendation.

### Module H — Barber & Salon Reference Mode
- **FR-27:** For any recommended or saved style, the system generates a structured, mobile-friendly **Barber & Salon Reference Card** containing: style name, category, top style & length, side style & fade/taper type, back & neckline style, beard details (if applicable), reference image / try-on preview, and daily styling instructions.
- **FR-28:** Users can view the card cleanly on a 360 px mobile screen and export/print it (Should-Have).

---

## 2. Non-Functional Requirements (NFR)

| ID | Category | Requirement & Measurable Target |
| :--- | :--- | :--- |
| **NFR-01** | **Performance** | Standard page loads and CRUD API responses complete in `< 1.5 s`; client-side MediaPipe analysis completes in `< 3 s` on modern mobile/desktop browsers; images compressed to `≤ 1280 px` before upload; Lighthouse Performance & Accessibility score **≥ 80** on main pages. |
| **NFR-02** | **Serverless Reliability** | Every API route completes within Vercel Hobby serverless timeout limits; database connections are cached via `global._mongoose`; all external AI calls have explicit timeouts, 1 retry on malformed JSON, and graceful fallback responses (no unhandled 500s or blank screens). |
| **NFR-03** | **Security & Privacy** | Zero secrets in client bundles or Git history; strict server-side `userId` scoping on every private resource (IDOR-safe); `bcryptjs` password hashing (cost ≥ 10); Zod validation on every API input and AI output; per-user daily AI rate limits; explicit photo consent and cascading deletion. |
| **NFR-04** | **Usability & Responsiveness** | Mobile-first responsive UI verified from **360 px** smartphone screens up to desktop monitors; every data screen implements Loading, Empty, Success, and Error states; landing page communicates purpose within 10 seconds. |
| **NFR-05** | **Maintainability** | Strict TypeScript across frontend and backend; clear separation of concerns (`app/`, `components/`, `lib/ai.ts`, `lib/prompts.ts`, `lib/validators.ts`, `models/`); ESLint + Prettier clean. |
| **NFR-06** | **Zero-Budget Compliance** | 100% of production services run on verified free tiers (Vercel Hobby, MongoDB Atlas M0, Cloudinary Free, MediaPipe Apache 2.0, Gemini Flash Free, Cloudflare Workers AI 10k Neurons/day free hard cap) with no paid services activated without approval. |
| **NFR-07** | **Academic Explainability** | Every architectural component, formula, prompt, and API route must be cleanly documented and explainable by the student developer(s) during the viva. |

---

## 3. User Roles & Permissions Matrix

StyleSense AI uses a clean, minimal role model appropriate for a semester product:

| Capability / Resource | Guest (Unauthenticated) | Authenticated User (`role: "user"`) | Admin / Seed Operator (`role: "admin"`) |
| :--- | :---: | :---: | :---: |
| View Landing Page & Privacy Policy | Yes | Yes | Yes |
| Browse Public Style & Beard Catalogues (Read-Only) | Yes (Preview) | Yes (Full + Save) | Yes |
| Register / Log In | Yes | N/A | N/A |
| Upload Photo & Run Face/Hair Analysis | No (`401`) | Yes (Own data, rate-limited) | Yes |
| View / Edit / Delete Own Analyses, History, Saved Styles, Try-Ons | No (`401`) | **Own records only** | Own records |
| Access Another User's Analysis, Photo, or Profile | No (`401`) | **Forbidden (`403`/`404`)** | **Forbidden** (privacy by default) |
| Generate Barber Reference Card & Submit Feedback | No (`401`) | Yes (Own analyses) | Yes |
| Delete Own Account & All Associated Photos | No (`401`) | Yes | Yes |
| Seed / Manage Curated Style Catalogue (`styles` collection) | No | No | Yes (via seed script / protected admin route) |
