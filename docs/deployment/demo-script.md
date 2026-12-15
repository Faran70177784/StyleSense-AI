# StyleSense AI — 3–5 Minute Live Demo Script

> **Reference:** Follows **Section 16.3 (Demo Video: 3–5 minutes)** of the *Semester Project Guide*.  
> **Critical Rule:** Record directly on the **live production `.vercel.app` URL** (never `localhost`) with clear voiceover, and upload as an unlisted YouTube or Google Drive link accessible to anyone with the link.

---

## Segment 1 — The Problem & Target User (`0:00 – 0:30`)
- **On Screen:** Show Landing Page (`/`) on the live `.vercel.app` URL (and briefly show a real user interview quote if permitted).
- **Narration:**
  > *"Every few weeks, millions of men and women sit in a barber or salon chair hoping a celebrity photo will look good on them—and struggling to explain fades, lengths, or beard lines. Filter apps charge monthly subscriptions without explaining why a cut fits, and chatbots only give generic text. StyleSense AI solves this by combining measurable face and hair analysis, explainable recommendations, virtual try-on, and a mobile Barber Reference Card."*

---

## Segment 2 — Live Walkthrough on Production Vercel URL (`0:30 – 3:30`)

### 2A. Registration, Auth & Graceful Error Handling (`0:30 – 1:05`)
- **Action:** Open `/register`, create a fresh account (or log in to test account), land on `/dashboard` showing live quota and stats.
- **Error Case Demo (Required by Guide):** Go to `/analyze`, attempt to upload a `.pdf` file (or skip consent checkbox) → show the immediate clear validation error with **zero AI call made**.

### 2B. Consent, Photo Upload, Face/Hair/Beard Analysis & Correction Gate (`1:05 – 2:00`)
- **Action:** Check explicit photo-processing consent, upload a clear front-facing portrait.
- **Narration:** Point out MediaPipe extracting 478 facial landmarks and hair segmentation locally in WASM, uploading the compressed photo securely to Cloudinary, computing geometric face-shape ratios + confidence on the Node.js backend, and running Gemini Flash hair/beard JSON analysis.
- **Action:** On `/analyze/[id]`, show the ratios, confidence score, non-universal disclaimer, and adjust one attribute (e.g., hair density) before clicking **Confirm Profile → View Style Recommendations**.

### 2C. Recommendations, Beard Pairing, Barber Reference Card & Virtual Try-On (`2:00 – 3:05`)
- **Action:** On `/analyze/[id]/recommendations`, show ranked Men's Hairstyles (match score + grounded explanation) and Coordinated Beard Recommendations.
- **Action:** Click **Barber Card** → display the clean mobile-ready reference card (top, sides/fade, back, beard, daily styling).
- **Action:** Click **Virtual Try-On** (`/tryon/[analysisId]`) → apply an instant MediaPipe Hair Colour preview (and/or generative preview), drag the **Before / After Comparison Slider**, and highlight the AI-simulation disclaimer.

### 2D. Persistence: Saved Styles, History & Feedback (`3:05 – 3:30`)
- **Action:** Click **Save** on a style → visit `/saved` and `/history` → submit **"Was this accurate?"** feedback → refresh the page to prove MongoDB persistence.

---

## Segment 3 — Under the Hood (`3:30 – 4:30`)
- **On Screen:** Briefly show the Architecture Diagram (`docs/design/system-architecture.md`), `lib/ai.ts` + `lib/recommender.ts` + `lib/tryon-provider.ts`, and `docs/testing/ai-evaluation.md`.
- **Narration:**
  > *"Under the hood, StyleSense AI is a Next.js full-stack Node.js app on Vercel. Secrets never touch the browser. We enforce Zod validation on every request and every AI JSON response, isolate providers in dedicated modules, enforce per-user daily quotas, and evaluated our geometric engine on a 30-case benchmark—achieving 80.0% Top-1 and 96.7% Top-2 accuracy while honestly documenting beard and bangs failure cases."*

---

## Segment 4 — Impact, Limitations & Future Work (`4:30 – 5:00`)
- **On Screen:** Show mobile `360 px` view of the Barber Reference Card and Privacy/Delete controls in `/settings`.
- **Narration:**
  > *"StyleSense AI turns grooming guesswork into an explainable, privacy-first workflow—with full photo and account deletion. Today it runs entirely on free tiers, so generative try-on is a best-effort simulation rather than perfect photorealism. Next, we plan to calibrate confidence on larger consented datasets, swap in higher-fidelity try-on models behind our provider interface, and add B2B salon tools. Thank you for watching."*
