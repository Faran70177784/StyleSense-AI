# Stage 1 Deliverable — One-Page Idea Pitch, MoSCoW Scope & Backup Ideas

> **Status:** Aligned with Project Owner Architecture Direction Approval (`docs/planning/architecture-approval-record.md`) · **Pending 5+ Real User Interviews before Instructor Submission**

---

## 1. One-Line Pitch (University Guide Stage 1, Step 6 Format)

> **For** young adults (men and women, ages 18–35) who struggle to select flattering hairstyles or beard styles and struggle to communicate haircut details to their barber or stylist, **StyleSense AI** is a responsive AI-powered web application—designed for zero-budget academic development using available free tiers and open-source technologies, subject to their usage limits, service terms, and availability—that analyses facial proportions and hair characteristics to deliver explainable, preference-aware hairstyle and beard recommendations, visual style previews, and a structured Barber/Salon Reference Card. **Unlike** paywalled mobile filter apps (*FaceApp*, *BeardStyle AI*) or generic chatbots (*ChatGPT*), it combines measurable landmark analysis, user-correctable hair attributes, coordinated hair + beard pairing, persistent grooming history, and actionable barber instructions in one web platform.

---

## 2. Target User & Problem Evidence

- **Primary Target User:** University students and young professionals (ages 18–35) who visit barbers or salons regularly and want confidence before changing their hairstyle, beard, or hair colour.
- **Problem Summary:** Selecting styles from celebrity photos causes frequent mismatch, wasted grooming spend, weeks of regrowth regret, and chairside miscommunication.
- **User Interview Evidence:** **`[PENDING — 0 of 5 real interviews recorded.]`** Genuine participant quotes and frequency/cost figures will be inserted from `docs/research/interview-results.md` once at least 5 real users are interviewed.

---

## 3. Alternatives & Market Gap

1. **BeardStyle AI / AI Haircut App (Google Play):** Mobile-only overlay apps with no explainable multi-factor analysis, no coordinated hair + beard recommendations, and no Barber Reference Cards.
2. **YouCam Makeup / FaceApp:** Lock realistic hairstyles/beards behind recurring subscriptions or credit walls, stamp watermarks on free exports, and provide zero styling reasoning.
3. **ChatGPT / General AI & Manual Barber Consultation:** Unstructured text advice with no geometric landmark measurement, no visual preview slider, no persistent grooming dashboard, and verbal miscommunication risk.

**Our Gap:** End-to-end explainable styling consultation (**Measure → Confirm → Recommend → Preview → Barber Card → Save History**) in a privacy-respecting responsive web app designed for zero-budget academic development using available free tiers and open-source technologies, subject to their usage limits, service terms, and availability.

---

## 4. Approved AI Technique Summary (Level 3 Target)

- **Computer Vision (Approved — MediaPipe WASM, Apache 2.0):** Face Detector (`BlazeFace`), Face Landmarker (478 landmarks), and candidate Hair Segmenter (`hair_segmenter.tflite`).
- **Geometric Face-Shape & Weighted Recommender (Approved — Deterministic Node.js):** Reproducible facial ratios + heuristic quality score + User Correction Gate feeding a transparent 5-factor recommender over a curated Men's/Women's/Beard catalogue.
- **Optional AI Explanations (Conditional — Gemini API):** Optional grounded JSON explanations keyed strictly to catalogue slugs (with deterministic fallback; **never Gemini Free with real customer photographs**).
- **Virtual Try-On (`TryOnProvider`):** Instant Canvas hair-colour recolouring over the hair mask + **Cloudflare Workers AI FLUX.2 Klein 4B classified strictly as Experimental Benchmarking Only** (multi-reference `multipart/form-data`, `< 512×512` inputs; not a mandatory dependency until benchmarked; deprecated SD 1.5 inpainting rejected).

---

## 5. Feature Prioritization — MoSCoW Scope (Semester-Achievable V1)

### Must Have (Required Live on Vercel for Evaluation)
1. Authentication & User Management (register, login, logout, hashed passwords, protected routes, profile, preferences, single-photo & cascading account deletion).
2. Explicit photo consent, validated upload (`≤ 4 MB`, MIME, magic bytes, `≥ 256×256`), and cloud image storage.
3. MediaPipe Face Detection + 478 Landmarks + Geometric Face-Shape Estimation with confidence, disclaimer, and **User Confirmation/Correction Gate**.
4. Curated Men's Hairstyle, Women's Hairstyle & Beard Catalogue + Transparent Multi-Factor Recommender + Coordinated Beard Pairing + Grounded Explanations (with deterministic fallback).
5. Mobile-friendly **Barber & Salon Reference Card**.
6. Personal Dashboard, Saved Styles CRUD, searchable/paginated History, `"Was this accurate?"` feedback, and per-user daily limits.
7. Responsive mobile-first (`360 px`) & desktop UI, landing page, privacy policy, and Loading/Empty/Error states.

### Should Have (Planned This Semester)
1. Instant Hair-Colour Preview via MediaPipe Hair Segmenter + Custom Canvas Recolouring with Before/After Slider.
2. Experimental **FLUX.2 Klein 4B** benchmark behind `TryOnProvider` (enabled in UI only if quality, identity preservation, reliability, and cost pass evaluation).
3. Printable/downloadable Barber Reference Card & Dashboard analytics charts.

### Could Have (Only If Time Remains)
1. Side-by-side comparison of two saved styles.
2. Installable PWA manifest for barbershop convenience.
3. Optional bilingual (English/Urdu) barber terminology.

### Won't Have (Explicitly Out of Scope)
Native iOS/Android apps; salon booking/payments marketplace; real-time 60 FPS AR video hair physics; deprecated SD 1.5 inpainting; training models on biased/preview datasets or customer photos; commercial operation on Vercel Hobby.

---

## 6. Two Backup Project Ideas (Required by University Guide Stage 1)

1. **CampusFlow — Past-Paper & Weak-Topic Revision Coach:** For university undergraduates preparing for exams across 5–6 courses. Upload past papers → OCR/extraction → structured topic tagging & frequency charts → exam-style practice quiz generation → automated grading & weak-topic progress tracking.
2. **BillWise — Household Electricity & Utility Bill Slab Analyzer:** For urban households and hostel/shared-flat residents facing unexpected electricity tariff slab jumps. Photograph monthly bill → structured extraction (units, tariff slab, taxes, due date) → deterministic slab calculator → history-aware appliance-reduction plan comparing 3–6 months of stored bills.
