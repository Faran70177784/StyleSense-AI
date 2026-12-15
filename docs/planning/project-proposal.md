# StyleSense AI — Semester Project Proposal

> **Academic Reference:** Prepared in accordance with **Appendix A (Project Proposal Template)** and **Week 3 / Stage 2** requirements of the *Semester Project Guide: From Idea to Live AI App*.  
> **Architecture Basis:** Aligned with [architecture-approval-record.md](architecture-approval-record.md) and verified Phase 1 research (`docs/research/architecture-readiness-report.md`).  
> **Academic Integrity Notice:** No user interviews, quotations, statistics, user feedback, or evaluation results have been fabricated. Missing student/course metadata and the five genuine user interviews remain explicitly marked **`[PENDING]`**.

---

## Appendix A — Document Header

| Field | Details |
| :--- | :--- |
| **Project Title** | **StyleSense AI** — *Your Face. Your Style. Your Confidence.* |
| **Student Name(s) & ID(s)** | `[PENDING: Insert Student Name(s) and University ID(s)]` |
| **Course / Instructor** | `[PENDING: Insert Course Name & Instructor Name]` |
| **Milestone / Submission Date** | Week 3 · Milestone 1 (`[PENDING: Insert Exact Submission Date]`) |
| **Architecture Path** | **Path A (Recommended):** Next.js App Router Full-Stack (React + TypeScript + Node.js Route Handlers) on Vercel |
| **Target AI Depth** | **Level 3 — Engineered AI** (Pretrained CV Models + Deterministic Geometric & Recommendation Algorithms + Optional Generative AI Services + Persistent History) |

---

## 1. Project Title & One-Line Pitch

**StyleSense AI**

> **For** young adults (men and women, ages 18–35) who struggle to select flattering hairstyles or beard styles and struggle to communicate haircut details to their barber or stylist, **StyleSense AI** is a responsive AI-powered web application—designed for zero-budget academic development using available free tiers and open-source technologies, subject to their usage limits, service terms, and availability—that analyses facial proportions and hair characteristics to deliver explainable, preference-aware hairstyle and beard recommendations, visual style previews, and a structured Barber/Salon Reference Card. **Unlike** paywalled mobile filter apps (*FaceApp*, *BeardStyle AI*) or generic chatbots (*ChatGPT*), it combines measurable landmark analysis, user-correctable hair attributes, coordinated hair + beard pairing, persistent grooming history, and actionable barber instructions in one web platform.

---

## 2. Evidence-Based Problem Statement

### Verified Research Findings (Reviewed Dec 2026)
- **Fragmented & Paywalled Consumer Tools:** Public listings and product documentation confirm that existing mobile grooming apps either restrict scope to a single feature (*BeardStyle AI*, Google Play) or gate realistic hairstyle previews behind subscriptions and credit systems (*YouCam Makeup*, *FaceApp Pro*) without explaining styling rationale or generating barber instruction cards.
- **Unstructured General-Purpose AI:** General chatbots (*ChatGPT*) return unstructured text advice without reproducible facial landmark measurements, interactive style catalogues, or persistent grooming dashboards.

### Working Assumptions Awaiting Real User Interviews
- Many customers choose celebrity hairstyles from social media without knowing whether those cuts suit their facial proportions, hair texture (straight, wavy, curly, coily), hair density, or daily styling routine.
- Unsatisfactory haircuts carry direct financial cost and multi-week regrowth regret.
- Everyday clients often lack technical barbering terminology (low taper vs. mid skin fade, guard numbers, neckline shape, beard cheek-line blending), causing chairside miscommunication.

> **`[PENDING — REAL USER INTERVIEW EVIDENCE REQUIRED BEFORE INSTRUCTOR SUBMISSION]`**  
> Per University Guide Stage 1 Step 3 and Section 19 (Academic Integrity), **0 of 5 genuine user interviews** have been recorded so far in `docs/research/interview-results.md`. Insert real findings and verbatim quotes from **at least 5 target users** below before final submission:
> - **Observed Frequency & Spend Summary:** `[PENDING: Insert actual grooming frequency, spend, and dissatisfaction patterns from ≥ 5 interviewed users]`
> - **Quote 1 (Regular Barber Client):** `"[PENDING — Real verbatim quote with consent]"`
> - **Quote 2 (Regular Salon Client):** `"[PENDING — Real verbatim quote with consent]"`
> - **Quote 3 (Hairstyle Experimenter):** `"[PENDING — Real verbatim quote with consent]"`
> - **Quote 4 (Professional Barber / Hairstylist):** `"[PENDING — Real verbatim quote with consent]"`

---

## 3. Primary Target-User Persona

Following Section 8 of the University Guide, the proposal anchors around **one primary user persona** while supporting women's hairstyles as a first-class category and barbers/stylists as beneficiaries of the generated reference card.

| Attribute | Primary Persona Profile *(Provisional Working Persona — Refine After Real Interviews)* |
| :--- | :--- |
| **Name & Age** | Hamza, 21 |
| **Situation** | Undergraduate university student preparing for internships, campus events, and regular barber visits (assumed every 3–4 weeks with weekly beard trims; to be verified through real interviews). |
| **Device & Language** | Smartphone (mobile web, 360–430 px) for selfies and showing his reference card in the barber chair; laptop at home. Language: English. |
| **Goals** | Identify a flattering hairstyle + beard combination matched to his face proportions and wavy hair, preview styling options before cutting, and communicate exact instructions to his barber. |
| **Frustrations** | Celebrity reference photos look different on his own head; mobile filter apps charge recurring subscriptions without explaining *why* a cut works; vague verbal requests result in unsatisfactory haircuts. |

*Secondary users supported:* (a) Women (ages 18–35) seeking face-proportion, texture, and maintenance-aware hairstyle recommendations and hair-colour previews before salon visits; (b) Barbers and hairstylists reviewing the client's structured **Barber & Salon Reference Card**.

---

## 4. Existing Solutions & Competitive Gap

We investigated **six** existing alternatives (exceeding the University Guide's minimum of three). Capabilities and pricing notes below reflect public product pages and store listings **reviewed in December 2026**; pricing, credits, and tiers are subject to regional variation and vendor change and are not presented as permanent facts:

| Existing Alternative & Source URL (Reviewed Dec 2026) | Verified Capabilities | Verified Limitations & Gaps |
| :--- | :--- | :--- |
| **1. BeardStyle AI** (`https://play.google.com/store/apps/details?id=com.aisoftwares.beardstyleai`) | Android virtual beard try-on presets (stubble, trimmed, full) and local save/share. | Beard-only (no hairstyles or hair+beard pairing); Android-only; no facial proportion analysis, explanations, or Barber Card. Exact in-app purchase tiers were not publicly verifiable without installation. |
| **2. Man AI Hairstyle Photo Editor / AI Haircut App** (`https://play.google.com/store/apps/details?id=com.sobkhobor.haircut`) | Android men's photo editor with basic face-shape detection and hairstyle/beard/colour overlays. | Casual overlay photo editor rather than an explainable consultation platform; men-focused; no user correction of uncertain AI; no Barber Card or web dashboard. Exact IAP tiers not publicly verifiable. |
| **3. YouCam Makeup** (`https://www.perfectcorp.com/consumer/apps/ymk`) | Mobile AR hair colour try-on and generative AI hairstyle previews inside a beauty/makeup suite. | Public listings (Dec 2026) report a freemium credit gate (small starter credit pool, credits consumed per AI hairstyle generation) and paid Premium subscription tiers (region-dependent). Makeup-first; lacks men's beard styling and barber cards. |
| **4. FaceApp** (`https://www.faceapp.com/`) | High-realism portrait editing for hairstyles, bangs, hair colour, and beards on iOS/Android. | Public listings (Dec 2026) report that most realistic hairstyles/beards require a paid FaceApp Pro subscription (region-dependent), with watermarks and ads on free exports; zero styling explanations or preference ranking. |
| **5. ChatGPT / General AI** (`https://chatgpt.com/`) | Conversational text/multimodal advice on haircuts (rate-limited free tier; paid subscription tiers available). | Fails the **ChatGPT Test** comparison: no reproducible geometric landmark measurement, unstructured prose, no filterable style catalogue, no visual preview slider, no persistent dashboard or Barber Card. |
| **6. Manual Barber Consultation & Social Media** | Browsing Instagram/Pinterest and describing desired cuts verbally. | Zero visual preview before cutting; frequent mismatch with celebrity models; clients often lack technical barbering vocabulary (assumption to be verified in interviews). |

**Market Gap:** No privacy-respecting responsive web application unites **measurable facial landmark analysis → user-correctable hair/beard profile → explainable multi-factor recommendations (hair + beard) → visual preview → structured Barber/Salon Reference Card → persistent user history**.

---

## 5. Main User Flow & Image Processing Architecture (7 Steps)

1. **Register / Log In & Preferences:** User creates an account on phone or laptop and selects grooming category (Men's Hair + Beard or Women's Hair), maintenance level (low/medium/high), and desired style vibe.
2. **Explicit Consent & Client Compression:** User accepts the explicit photo-processing consent notice and selects a front-facing portrait. The browser compresses/resizes the image client-side (`≤ 1280 px`, `≤ 4 MB` to stay safely below Vercel's 4.5 MB serverless body limit); raw uncompressed camera originals are never uploaded or stored on the server.
3. **Browser-Side CV Extraction (Untrusted Client Step):**
   - **Browser-side face detection:** MediaPipe Face Detector (`BlazeFace`) checks single-face visibility and bounding box.
   - **Browser-side landmark extraction:** MediaPipe Face Landmarker extracts 478 3D landmarks and head-pose angles.
   - **Candidate hair segmentation:** MediaPipe Hair Segmenter (`hair_segmenter.tflite`, candidate) extracts hair-region coverage metrics.
   - **Data transmitted to backend:** The browser transmits the compressed portrait (for Cloudinary history storage if consented) plus a compact JSON payload of extracted bounding box, pose, brightness, ratios, and hair coverage over HTTPS.
4. **Backend Validation, Geometric Calculation & User Correction Gate:** The Node.js backend treats **all browser-generated landmarks, masks, and client inputs as untrusted data**—re-validating image magic bytes, dimensions (`≥ 256×256`), and strict Zod range/plausibility bounds on every CV field before computing geometric face-shape proportions and a **heuristic confidence / analysis-quality score (`0.00–1.00`)**. The user then **confirms or corrects** face shape, hair texture, length, density, and beard status before ranking.
5. **Deterministic Multi-Factor Recommendations & Optional Explanations:** A transparent deterministic Node.js weighted engine ranks compatible styles from the curated catalogue (men's hairstyles, women's hairstyles, and coordinated beard styles). An optional explanation service (strictly separated from image generation and Zod-validated) adds grounded plain-language explanations—falling back cleanly to deterministic reasoning whenever unavailable.
6. **Visual Preview & Optional Experimental Try-On:** User previews hair-colour changes via custom Canvas luminance-preserving recolouring inside the hair mask (keeping facial pixels untouched), compares before/after with an interactive slider, and—only if experimental benchmarking succeeds—optionally tests generative try-on behind a provider-independent `TryOnProvider`.
7. **Barber Reference Card, History & Feedback:** User opens a mobile-friendly **Barber & Salon Reference Card** (top style/length, side/fade type, back/neckline, beard details, styling instructions, reference visual), saves favourite styles to their persistent dashboard/history, and submits usability/relevance feedback.

---

## 6. AI Component, Verification Pipeline & Separated Evaluation Strategy (Level 3 Target)

### 6.1 Separated Components (Pretrained CV, Deterministic Algorithms & Optional Generative Services)
1. **Pretrained Computer Vision Models (Approved Candidates — MediaPipe WASM, Apache 2.0):**
   - **Face Detector (`BlazeFace`)** & **Face Landmarker (478 landmarks):** Extracts bounding box, head pose, and facial landmarks locally in the browser.
   - **Hair Segmenter (`hair_segmenter.tflite`, candidate):** Segments hair pixels for coverage metrics and hair-colour preview (with documented selfie-mode limitations on fine braids, mohawks, wispy flyaways, dark-on-dark backgrounds, and headwear).
2. **Custom Deterministic Geometric Engine (Approved — Node.js TypeScript):** Computes reproducible proportion ratios (`length/width`, `forehead/jaw`, `cheekbone/jaw`, `chin angle`) and outputs a face-shape estimate alongside a **heuristic confidence / analysis-quality score (`0.00–1.00`)** derived from **face visibility, head pose, landmark quality, lighting, and reliability of measured facial proportions**. This score is explicitly a **heuristic quality indicator—not a statistically calibrated probability** unless formal statistical calibration is later implemented and validated. Users always pass through a **User Confirmation & Correction Gate**.
3. **Deterministic Weighted Recommendation Engine (Approved — Node.js TypeScript):** Transparent 5-factor formula over the curated style catalogue: Face Shape (30%) + Hair Texture (25%) + Length & Density (20%) + Maintenance (15%) + Vibe & Beard Pairing (10%). This is a deterministic rule-based ranking algorithm—not a separately trained ML model—and face shape alone is never definitive.
4. **Optional AI Explanation Service (Conditional — Gemini API, Strictly Separate from Image Generation):** Optional text-only structured JSON explanations keyed strictly to pre-ranked catalogue slugs. **Gemini Free Tier is never used with real customer photographs**; deterministic explanations serve as a first-class fallback.
5. **Provider-Independent Virtual Try-On (`TryOnProvider`):**
   - **Custom Canvas Hair-Colour Recolouring (Deterministic, Conditional on Hair Mask):** Instant client-side luminance-preserving tinting of masked hair pixels.
   - **Cloudflare Workers AI FLUX.2 Klein 4B (Experimental Benchmarking Only):** Multi-reference `multipart/form-data` editing (`input_image_0..3`, each `< 512×512` px; Apache 2.0 upstream; Zero Data Retention; **no binary mask inpainting claimed**). **Not a mandatory V1 dependency** until benchmarked for identity preservation, quality, reliability, and actual cost.

### 6.2 Safe Verification Pipeline & Serverless Rate Limiting
- **Untrusted Input Defense:** Every backend route enforces Auth.js session verification, explicit consent, server-side MIME/magic-byte/`≥ 256×256` checks, and strict Zod validation on both client-submitted CV JSON and external AI JSON outputs (with 1 stricter retry on malformed JSON and deterministic fallback on failure).
- **Serverless-Safe Rate Limiting:** Daily per-user AI limits and auth throttling require a **shared, persistent mechanism suitable for stateless serverless deployment** (rather than ordinary in-memory counters, which reset on cold starts and are not shared across concurrent Vercel instances). The exact rate-limiting backing store (e.g., persistent database counters vs. another zero-cost serverless store) remains to be validated during Phase 3/4 without introducing any paid dependency.

### 6.3 Four-Track Evaluation Methodology (University Guide Section 12.5)
We strictly separate evaluation into **four distinct tracks** and do **not** treat subjective hairstyle suitability as an objectively correct classification:

1. **Face-Shape Estimation Evaluation:**
   - **Reference Labeling Protocol:** Establish reference labels on an **exploratory consent-based set of 20–50 images** (consented volunteer portraits + CC0/synthetic images spanning men & women, varied lighting, angles, and beards) using human assessment guided by documented geometric criteria (2–3 annotator consensus).
   - **Metrics:** Agreement with reference labels (Top-1 and Top-2 agreement) and confusion matrix where applicable to diagnose failure modes (e.g., bangs, heavy beards, pose tilt).
   - **Scope Limitation:** Explicitly documented as an **exploratory university evaluation set**—it does **not** demonstrate commercial demographic generalization (which requires a much larger, demographically balanced dataset).
2. **Hairstyle & Beard Recommendation Evaluation (Subjective):**
   - Evaluated via **user-rated relevance, satisfaction, preference match, and Top-1/Top-2 acceptance** during live user testing, alongside deterministic rule-consistency and zero-hallucination verification.
3. **Technical System Evaluation:**
   - Measure **processing time (latency), API failures, validation failures, and fallback success rate** across end-to-end tests and simulated provider outages.
4. **User Experience Evaluation:**
   - Observe **at least 5 real target users** on the live deployment, measuring **task completion, usability feedback, and Barber Reference Card usefulness**.

---

## 7. MoSCoW Feature Prioritization (Semester-Achievable V1)

| Priority | Features |
| :--- | :--- |
| **Must Have** *(Works live on Vercel)* | 1. Auth & user management (hashed passwords, protected routes, profile, preferences, individual-photo & full-account deletion).<br>2. Explicit photo consent, strict upload validation (`≤ 4 MB`, magic bytes, `≥ 256×256`), and cloud image storage.<br>3. Browser MediaPipe Face Detection + 478 Landmarks + server-side untrusted-input validation + Geometric Face-Shape Estimation (heuristic quality score + **User Correction Gate**).<br>4. Curated Men's Hairstyle, Women's Hairstyle & Beard Catalogue + Deterministic Multi-Factor Recommender + Coordinated Beard Pairing + Grounded Explanations (with deterministic fallback).<br>5. Mobile-friendly **Barber & Salon Reference Card**.<br>6. Personal Dashboard, Saved Styles CRUD, searchable/paginated History, feedback widget, and **shared persistent serverless rate limits**.<br>7. Responsive mobile-first (`360 px`) & desktop UI, landing page, privacy policy, and Loading/Empty/Error states. |
| **Should Have** *(Planned this semester)* | 1. Instant Canvas hair-colour preview over candidate MediaPipe Hair Segmenter mask + Before/After slider.<br>2. Experimental **FLUX.2 Klein 4B** benchmark behind `TryOnProvider` (enabled in UI only if quality, identity, reliability, and cost pass evaluation).<br>3. Printable/downloadable Barber Reference Card & Dashboard analytics charts. |
| **Could Have** *(Only if time permits)* | 1. Side-by-side comparison of two saved styles.<br>2. Installable PWA manifest for barbershop access.<br>3. Optional bilingual (English/Urdu) barber terminology. |
| **Won't Have** *(Explicitly out of scope)* | Native iOS/Android mobile apps; salon booking/payments marketplace; 60 FPS AR video hair physics; deprecated SD 1.5 inpainting; general training on biased/preview datasets or customer photos; commercial operation on Vercel Hobby. |

---

## 8. Technology Stack (Approved vs. Conditional vs. Rejected)

*Designed for zero-budget academic development using available free tiers and open-source technologies, subject to their usage limits, service terms, and availability (terms reviewed Dec 2026):*

| Category | Technology | Governance Status | Verified Terms & Rationale (Reviewed Dec 2026) |
| :--- | :--- | :---: | :--- |
| **Full-Stack Core** | Next.js (App Router), React, TypeScript, Tailwind CSS, Zod, Git/GitHub | **Approved** | Path A single-repo Node.js full-stack; MIT / Apache 2.0. |
| **Computer Vision** | MediaPipe Face Detector & Face Landmarker (+ Hair Segmenter candidate) | **Approved Candidates** | Apache 2.0 client WASM (`ai.google.dev`); selfie limitations documented. |
| **Academic Hosting** | Vercel (Hobby Plan) | **Approved (University Only)** | Non-commercial only (`vercel.com/legal/terms`); **must opt out of AI Model Training**; 4.5 MB payload cap. |
| **Database** | MongoDB Atlas M0 + Mongoose | **Conditional** | 512 MB uncompressed BSON+indexes, 500 conns, 100 ops/s, 30-day idle pause (`mongodb.com/docs`); subject to operational testing. |
| **Authentication** | Auth.js + `bcryptjs` | **Conditional Candidate** | Open-source (ISC/MIT, no MAU paywall); `trustHost: true` for Vercel. |
| **Image Storage** | Cloudinary (Free Plan) | **Conditional Candidate** | 25 rolling 30-day credits (`cloudinary.com`); permits commercial use; subject to deletion & privacy verification. |
| **AI Explanations** | Google Gemini API (Text/JSON Only) | **Conditional (Optional)** | Optional structured explanations only (`ai.google.dev/gemini-api/docs/pricing`); **never Gemini Free with real customer photos**; deterministic fallback built in. |
| **Generative Try-On** | Cloudflare Workers AI — FLUX.2 Klein 4B (`TryOnProvider`) | **Experimental Only** | Apache 2.0, 10k free Neurons/day (`5.37` in / `26.05` out per 512 tile), Zero Data Retention, `multipart/form-data` (`< 512×512`) (`developers.cloudflare.com`); non-mandatory until benchmarked. |
| **Rejected** | SD 1.5 Inpainting (deprecated), `UniqueData` 44-img training, `niten19` female-only general training, Gemini Free real photos, Vercel Hobby commercial use, unsupported FLUX.2 mask claims | **Rejected** | Excluded by Phase 1 Technical Validation Audit. |

---

## 9. System Architecture Sketch

The browser **never** accesses database credentials, Cloudinary write secrets, or private AI provider keys. All browser-generated CV data is treated as **untrusted input** and re-validated server-side.

```text
+-------------------------------------------------------------------------+
|  USER'S BROWSER (Mobile 360px / Laptop — Next.js React + TypeScript)    |
|  Explicit Consent | Client Compression (<=1280px, <=4MB)                |
|  MediaPipe WASM (Face Detector + 478 Landmarks + Candidate Hair Mask)   |
|  -> Sends compressed portrait + untrusted CV JSON over HTTPS            |
+------------------------------------+------------------------------------+
                                     | HTTPS (HTTP-only Session Cookie)
                                     v
+-------------------------------------------------------------------------+
|  VERCEL — NEXT.JS BACKEND (Node.js Route Handlers: app/api/**)          |
|  Auth.js Session & userId Guard | Zod Validation (Untrusted CV & Files) |
|  Shared Persistent Serverless Rate Limiter (Provider TBD — No In-Memory)|
|  Geometric Engine (Heuristic Score) + 5-Factor Weighted Recommender     |
|  Optional Explanation Service (Zod + Fallback) | Swappable TryOnProvider|
+-----------+------------------------+-------------------------+----------+
            |                        |                         |
            v                        v                         v
+-------------------+   +-------------------------+   +-------------------+
| MongoDB Atlas M0  |   | Isolated AI Services    |   | Cloudinary Free   |
| (Conditional)     |   | - Optional Gemini Text  |   | (Conditional)     |
| users, prefs,     |   |   (No Free Real Photos) |   | Resized Portraits |
| sessions, face,   |   | - Experimental CF       |   | Saved Previews    |
| hair, styles,     |   |   FLUX.2 Klein 4B (ZDR) |   | Signed Deletion   |
| recs, saved, fb   |   |                         |   | (To Be Verified)  |
+-------------------+   +-------------------------+   +-------------------+
```

---

## 10. Data, Privacy, Photo Retention & Dataset Strategy

### Photo Retention & Deletion Policy
1. **Original Image Storage:** Raw uncompressed camera originals are compressed/resized client-side (`≤ 1280 px`, `≤ 4 MB`) before upload and are **not** stored on the server.
2. **Processed Image Storage:** Resized portraits (when retained for user history) and user-saved visual previews are intended for storage in Cloudinary (conditional candidate) under user-scoped paths (`stylesense/<userId>/`), referenced by HTTPS URL and `public_id` in MongoDB.
3. **Temporary Image Retention:** Browser WASM tensors/canvases are released after inference; server upload buffers remain transient in request memory and are never written to Vercel's ephemeral disk. Academic test photos are purged after evaluation.
4. **Individual Image Deletion:** Users can request deletion of any single uploaded photo/session.
5. **Associated Analysis & Recommendation Deletion:** Deleting a session removes all linked MongoDB records (`analysis_sessions`, `face_analyses`, `hair_analyses`, `recommendations`, `tryon_jobs`, `feedback`).
6. **Full Account Deletion:** Account deletion removes all user-owned MongoDB records across every collection and triggers deletion of associated stored image assets.
7. **External Storage Deletion Verification:** Signed server-side asset deletion via the Cloudinary API is an explicit implementation requirement, **not a pre-verified guarantee**—actual external deletion behaviour and edge-case handling must be integration-tested and verified against the live provider during development and QA before claiming confirmed external erasure.

### Privacy & Dataset Strategy
- **Privacy Safeguards:** Immediately opt out of Vercel Hobby AI Model Training (Team Settings → Data Preferences); use only synthetic or explicitly consented test photographs during development; never send real customer photos to Gemini Free Tier; enforce strict `userId` scoping (`404` IDOR defense) and persistent serverless rate limits.
- **Dataset Strategy:** Document all three initial datasets but exclude `UniqueData` (44-image commercial preview), `niten19` (100% female celebrities), and `tapakah68/matting-hairfaces` (unverified slug) from general training. Maintain an **exploratory 20–50 image consented evaluation set** for university evaluation, documenting its limitations and licensing honestly.

---

## 11. Top Three Risks & Fallback Plans

| # | Risk | Impact | Concrete Fallback Strategy |
| :---: | :--- | :--- | :--- |
| **1** | **Experimental FLUX.2 Klein 4B Try-On Fails Benchmark** (identity drift, `< 512×512` input detail loss, or Neuron quota exhaustion) | Unacceptable hairstyle/beard preview realism or API failures. | Keep `TryOnProvider` non-mandatory; deliver full V1 value via instant Canvas hair-colour preview, curated visual references, and Barber Reference Cards. |
| **2** | **Facial Landmark & Hair Analysis Uncertainty** (heavy beards, bangs, braids, headwear, or dim lighting distort ratios or masks) | Inaccurate face-shape estimate degrades recommendations. | Pre-upload quality gate + backend plausibility checks on untrusted CV JSON; display **heuristic quality score** + non-universal disclaimer; require **User Correction Gate** before ranking. |
| **3** | **Free-Tier Hosting, Serverless State & Privacy Limits** (Vercel 4.5 MB cap & Hobby AI training default; serverless cold starts breaking in-memory limits; M0 30-day idle pause) | `413` errors, bypassed rate limits, paused DB during viva, or privacy issues. | Opt out of Vercel AI training on Day 1; enforce `≤ 4 MB` compressed uploads; implement **shared persistent serverless rate limits** (never in-memory); never send real user photos to Gemini Free; run weekly `/api/health` keep-alive. |

---

## 12. Week-by-Week Development Timeline (Aligned with Guide Section 17)

| Weeks | Activities | Milestone / Deliverable |
| :---: | :--- | :--- |
| **1–2** | Problem discovery, competitor & dataset audit, technical validation, **5+ real user interviews**, Idea Pitch | Phase 1 Docs + Architecture Readiness + 2 Backups |
| **3** | Finalize & submit Appendix A Proposal (after inserting real interview quotes & student metadata) | **Milestone 1: Instructor-Approved Proposal** |
| **4** | System Design: user stories, mobile-first wireframes, finalized DB schema, API contract, security & AI pipeline design | Design Documents in `docs/design/` |
| **5** | Initialize Next.js + TypeScript + Tailwind + Auth.js + MongoDB Atlas M0; opt out of Vercel AI training; **Day-1 Vercel deploy** | Live `.vercel.app` URL with working auth |
| **6–7** | Seed curated Men's/Women's/Beard catalogue, profile/preferences, Cloudinary upload + consent (`≤ 4 MB`), persistent rate limits, CRUD | Working CRUD & Catalogue live |
| **8** | Integrate MediaPipe Face Detector + 478 Landmarks + backend untrusted-input validation + Geometric Engine + Correction Gate + Recommender | **Milestone 2: Mid-Term Demo on Live URL** |
| **9–11** | Complete Barber Reference Cards, optional grounded explanations (with fallback), Canvas hair-colour preview, experimental FLUX.2 Klein 4B benchmark, history, dashboard | Feature-complete live application |
| **12** | Four-track evaluation: exploratory 20–50 image face-shape eval, subjective recommendation ratings, technical latency/fallback tests, **5 real user UX tests**, 360 px mobile & desktop | Test Report & Evaluation Results in `docs/testing/` |
| **13** | Fix bugs found, verify external Cloudinary deletion live, security review (IDOR, Zod, magic bytes, rate limits, `npm audit`), Lighthouse 80+ | Stable production release |
| **14** | Complete `README.md`, 8-chapter Final Report PDF, 3–5 min live demo video, slides, AI-tool declaration | Complete documentation package |
| **15–16** | Final live verification using Appendix B (**Milestone 3: Final Submission**); live presentation & technical viva | Final Submission & Viva |

---

## 13. Idea Quality Test Score (Honest Self-Evaluation — Section 4)

Scoring: `0 = No`, `1 = Partly`, `2 = Clearly Yes`. Threshold: **≥ 12 / 16**, no zero in Criteria 1, 3, or 7.

| # | Criterion | Current Honest Score | Justification (No Unearned Points) |
| :---: | :--- | :---: | :--- |
| 1 | **Real user** | **1 / 2** | Specific user groups defined; **0 of 5 genuine interviews recorded yet** *(rises to `2/2` once 5+ interviews are logged in `docs/research/interview-results.md`)*. |
| 2 | **Real, frequent pain** | **1 / 2** | Grooming cost/regret pain and weekly beard grooming are working assumptions, though haircuts occur every 3–6 weeks; awaiting real interview evidence. |
| 3 | **AI is essential** | **2 / 2** | Passes Remove-the-AI test: pretrained computer vision models, facial proportion analysis, and style previews are core to the product. |
| 4 | **More than one AI call** | **2 / 2** | Integrates five distinct, clearly separated layers in a Zod-verified pipeline: (1) **pretrained/model-based AI & computer vision components** (MediaPipe Face Detector, 478-point Face Landmarker, candidate Hair Segmenter), (2) **custom deterministic geometric algorithms** (proportion ratios + heuristic quality score), (3) **deterministic weighted recommendation algorithms** (5-factor catalogue ranker—not a separately trained ML model), (4) **optional generative AI services** (optional Gemini text explanations strictly grounded in catalogue slugs + experimental FLUX.2 Klein 4B behind `TryOnProvider`), and (5) **human-in-the-loop verification**. |
| 5 | **Data and memory** | **2 / 2** | Persists profiles, preferences, analyses, user overrides, saved styles, history, Barber Cards, and feedback over time. |
| 6 | **Actionable output** | **2 / 2** | Leads directly to selecting a style, previewing it, and showing a structured Barber/Salon Reference Card in the chair. |
| 7 | **Feasible** | **1 / 2** | Designed for zero-budget academic development using available free tiers and open-source technologies (subject to their usage limits, service terms, and availability); experimental FLUX.2 Klein 4B try-on is safely scoped as non-mandatory until benchmarked. |
| 8 | **Differentiated** | **2 / 2** | Clearly passes the ChatGPT test and bridges the gap between paywalled filter apps and unstructured chatbots. |
| | **Total** | **13 / 16** | **Passes ≥ 12/16 threshold with no zeros in Criteria 1, 3, or 7** *(Projected `15 / 16` after 5+ real interviews & try-on benchmark)*. |

---

## 14. Two Backup Project Ideas (University Guide Stage 1 Requirement)

1. **CampusFlow — Past-Paper & Weak-Topic Revision Coach:** For university undergraduates preparing for midterms/finals across multiple courses. Upload past papers → OCR/extraction → structured topic tagging & frequency charts → exam-style practice quiz generation → automated grading & weak-topic progress tracking across the semester.
2. **BillWise — Household Electricity & Utility Bill Slab Analyzer:** For urban households and shared-flat/hostel residents surprised by progressive electricity tariff slabs. Photograph monthly bill → structured extraction (units, tariff slab, taxes, due date) → deterministic slab-threshold & cost calculator → history-aware appliance-reduction plan comparing 3–6 months of stored bills.
