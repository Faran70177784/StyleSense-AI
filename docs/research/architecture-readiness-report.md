# StyleSense AI — Architecture Readiness Report

> **Status:** Research Validation Complete — **Awaiting Project Owner Architecture Approval**  
> **Governance Rule:** Every technology below is a **recommended candidate** based on verified primary-source research. No candidate becomes an approved production dependency until the project owner signs off on the decisions in Section 9.

---

## 1. Final Research Conclusions

1. **Product Opportunity Is Validated Against Competitors:** Existing mobile grooming apps (*BeardStyle AI*, *Man AI Hairstyle Photo Editor*, *YouCam Makeup*, *FaceApp*) either lock realistic hairstyles/beards behind paywalls/credits or act as casual overlay editors without explainable multi-factor reasoning, coordinated hair + beard pairing, user-correctable analysis, or Barber/Salon Reference Cards. General chatbots (*ChatGPT*) lack measurable landmark analysis, curated visual catalogues, before/after previews, and persistent grooming dashboards.
2. **Initial Public Datasets Are Unsuitable for General Training:** Independent verification confirmed that `niten19/face-shape-dataset` is 100% female celebrities, `UniqueData/facial-hair-classification-dataset` is a 44-image binary commercial preview, and `tapakah68/matting-hairfaces` did not resolve publicly. Training custom classifiers from scratch on these datasets would introduce severe bias and licensing risk.
3. **Zero-Budget Feasibility Has Sharp Boundaries:** Core full-stack functionality, client-side Apache 2.0 MediaPipe computer vision, deterministic recommendations, Barber Reference Cards, and instant hair-colour mask previews are **100% feasible at \$0**. In contrast, **high-realism generative hairstyle/beard try-on** on free tiers is **experimental** after verifying that Gemini Free excludes image output and Cloudflare's SD 1.5 inpainting model is deprecated.
4. **Privacy Terms Must Drive Architecture:** Both **Vercel Hobby** (opted in by default to AI model training) and **Gemini Free Tier** (Google may train on Free Tier API inputs/outputs) carry data-use implications that require explicit opt-outs, non-mandatory Gemini Free design for real photos, and synthetic/consented test portraits during academic development.

---

## 2. Recommended Zero-Budget Stack (Candidates Pending Owner Approval)

| Layer | Recommended Candidate | Classification | Key Condition / Guardrail |
| :--- | :--- | :---: | :--- |
| **Full-Stack Framework** | Next.js (App Router), React, TypeScript, Tailwind CSS | **Recommended** | Path A single-repo Node.js architecture. |
| **Validation** | Zod | **Recommended** | Enforce `.max()` limits on all strings/arrays and AI JSON outputs. |
| **Database** | MongoDB Atlas (Free M0, 512 MB) + Mongoose | **Recommended** | Cache serverless connections; keep cluster warm to prevent 30-day idle pause. |
| **Authentication** | Auth.js + `bcryptjs` (cost ≥ 10) | **Recommended** | Full ownership of user records; set `trustHost: true` for Vercel. |
| **Image Storage** | Cloudinary (Free Plan, 25 rolling credits) | **Recommended** | Permits commercial use; enforce client compression (`≤ 1280 px`) & server-side signed deletion. |
| **Academic Hosting** | Vercel (Hobby Plan) | **Conditional** | **Strictly non-commercial**; must disable **AI Model Training** in Team Settings → Data Preferences; keep API payloads `≤ 4 MB` (under 4.5 MB ceiling). |

---

## 3. Recommended AI Architecture (Separated Subsystems — Level 3 Target)

1. **Image Validation & Face Detection (`Recommended`):** Client + server MIME/size (`≤ 4 MB`), magic-byte, corrupted-file, and `≥ 256×256` dimension checks + MediaPipe Face Detector (`BlazeFace`, Apache 2.0) enforcing 1 front-facing face, pose bounds, and lighting checks.
2. **Facial Landmark & Face-Shape Estimation (`Recommended`):** MediaPipe Face Landmarker (478 landmarks, Apache 2.0, browser WASM) → deterministic geometric ratio engine + confidence score + explicit non-universal disclaimer + mandatory **User Correction Gate**.
3. **Hair Segmentation & Optional Hair/Beard Analysis (`Conditional`):** MediaPipe Hair Segmenter (`hair_segmenter.tflite`, Apache 2.0 — selfie-mode limitations documented) + **optional** server-side Gemini Flash JSON estimation (never mandatory for real customer photos on Free Tier; full manual confirmation fallback always available).
4. **Recommendation Engine (`Recommended`):** Deterministic multi-factor Node.js ranker (Face Shape 30%, Hair Texture 25%, Length & Density 20%, Maintenance 15%, Vibe & Beard Pairing 10%) over a curated Men's Hairstyle, Women's Hairstyle, and Beard catalogue.
5. **AI Explanations (`Conditional`, Strictly Separate from Image Generation):** Grounded LLM explanations bound strictly to pre-ranked catalogue slugs via Zod, with automatic deterministic fallback if the LLM is unavailable or opted out.
6. **Virtual Try-On (`Conditional` / `Requires Further Testing`):**
   - **Hair Colour:** Custom Canvas luminance-preserving colour blend inside the MediaPipe hair mask (`Conditional` on mask edge quality).
   - **Hairstyle & Beard Transformation:** Swappable `TryOnProvider` interface — **FLUX.2 Klein 4B (`@cf/black-forest-labs/flux-2-klein-4b`, Apache 2.0, Zero Data Retention) classified as Experimental / Requires Further Testing** via `multipart/form-data` multi-reference editing (`< 512×512` inputs; **no mask inpainting claimed**).

---

## 4. Dataset Strategy

- **No Custom Training on Biased/Sample Sets:** Keep all three initial datasets documented in `docs/research/dataset-research.md`, but do **not** use `niten19/face-shape-dataset` (100% female) or `UniqueData/facial-hair-classification-dataset` (44-image commercial preview) as general training sets.
- **Exploratory University Evaluation Set (20–50 Images):** Assemble a balanced, explicitly consented + CC0/synthetic portrait set to satisfy University Guide Section 12.5 — documented transparently as an **exploratory academic benchmark**, **not** proof of broad demographic generalization.
- **Commercial Evaluation Requirement:** Before commercial launch, acquire or curate a large, demographically balanced, consent-governed evaluation dataset (hundreds to thousands of portraits) audited across gender, age, skin tone, and coily/curly/wavy/straight hair textures.

---

## 5. Privacy & Security Strategy

- **Zero Unreviewed Real Customer Photos:** Never route real customer photographs through any service without reviewing its data-use terms; use synthetic or explicitly consented test photographs during development.
- **Vercel Hobby Opt-Out:** Immediately disable **AI Model Training** in Vercel Team Settings → Data Preferences.
- **Gemini Free Separation:** Never make Gemini Free mandatory for processing real user portraits; disclose Free Tier data terms clearly wherever optional Gemini analysis is enabled.
- **Core Controls:** Strict server-side `userId` scoping on every private resource (IDOR-safe), `bcryptjs` password hashing, Zod validation on all inputs/outputs, magic-byte upload verification, per-user daily AI quotas, zero `NEXT_PUBLIC_` secrets, and cascading single-photo & full-account deletion across MongoDB and Cloudinary.

---

## 6. Virtual Try-On Feasibility

- **Verified High-Feasibility (Zero Budget):** Instant hair-colour preview using custom Canvas recolouring over the MediaPipe hair mask (100% face identity preserved, \$0, zero API latency; bounded by Hair Segmenter edge accuracy on braids/flyaways).
- **Verified Deprecated / Rejected:** Cloudflare Workers AI `@cf/runwayml/stable-diffusion-v1-5-inpainting` is **deprecated (Nov 2026)** and prone to identity drift/beard bleeding → **`Not Recommended`**.
- **Experimental Candidate (`Requires Further Testing`):** Cloudflare Workers AI **`flux-2-klein-4b`** (Apache 2.0, 5.37 in / 26.05 out Neurons per 512 tile, Zero Data Retention, `multipart/form-data` multi-reference editing with `< 512×512` inputs, **no confirmed binary mask parameter**). Must complete a live hairstyle & beard identity-preservation benchmark before committing to it for production.
- **Commercial Upgrade Path:** Paid flagship editors (e.g., FLUX Kontext / Gemini Paid Image Edit at ~\$0.03–\$0.05/image) gated behind Pro subscriptions or credit packs.

---

## 7. Commercial Migration Requirements

Before any commercial launch, StyleSense AI must complete six mandatory upgrades:
1. **Hosting:** Migrate off Vercel Hobby (non-commercial) to **Vercel Pro (\$20+/mo, AI training opted out by default)** or dedicated cloud hosting with a Data Processing Agreement (DPA).
2. **LLM Privacy:** Upgrade Gemini Free → **Gemini Paid Tier** (or zero-retention commercial LLM) so customer data is never used for model training.
3. **Database:** Upgrade MongoDB Atlas M0 → **Flex / M10+** (removes 512 MB cap, 100 ops/sec cap, and 30-day idle pause).
4. **Storage & Bandwidth:** Monitor Cloudinary's 25 rolling credits; evaluate Cloudflare R2/S3 for high-egress portrait storage.
5. **Try-On Model & Unit Economics:** Swap `TryOnProvider` to a benchmarked commercial-grade editing model and gate try-on usage behind credits/subscriptions.
6. **Legal & Fairness:** Implement GDPR/biometric compliance (retention limits, explicit biometric release, DPIA) and run a large-scale demographic fairness audit.

---

## 8. Unresolved Risks

| # | Risk | Severity | Planned Mitigation |
| :---: | :--- | :---: | :--- |
| 1 | **FLUX.2 Klein 4B Hairstyle & Beard Identity Preservation Unbenchmarked** (`< 512×512` input cap, no mask parameter) | **High** | Run a small live benchmark on consented/synthetic portraits; keep hair-colour mask + curated visual previews as reliable fallback. |
| 2 | **User Interviews Still Pending (0 of 5 Recorded)** | **High** | Conduct ≥ 5 genuine interviews using `docs/research/interview-questionnaire.md` before instructor proposal submission. |
| 3 | **Vercel 4.5 MB Payload Ceiling vs. Raw Smartphone Photos** | **Medium** | Enforce client-side compression (`≤ 1280 px`) and `≤ 4 MB` server upload limit (or direct signed Cloudinary upload). |
| 4 | **MediaPipe Hair Segmenter Edge Artifacts** (braids, flyaways, headwear, dark backgrounds) | **Medium** | Document limitations honestly in UI; provide clear photo guidelines and intensity slider. |
| 5 | **MongoDB Atlas M0 30-Day Idle Auto-Pause** | **Low–Med** | Weekly `/api/health` keep-alive check before evaluation. |

---

## 9. Decisions Requiring Project Owner Approval

Before proceeding, please review and approve:
1. **Core Stack Approval:** Approve **Next.js + TypeScript + Tailwind + MongoDB Atlas M0 + Auth.js + Cloudinary + Zod** (hosted on **Vercel Hobby with AI Model Training opted out** for the non-commercial university project).
2. **AI Privacy Policy Approval:** Confirm that **Gemini Free Tier** remains strictly **optional** (never mandatory for real customer photos, with full manual confirmation + deterministic explanation fallbacks) and that only **synthetic or explicitly consented test photos** are used during development.
3. **Virtual Try-On Scope Approval:** Confirm retiring deprecated **SD 1.5 Inpainting** and classifying **Cloudflare Workers AI `flux-2-klein-4b`** as **Experimental / Requires Further Testing** (multi-reference editing, not masked inpainting) alongside instant Canvas hair-colour recolouring.
4. **Dataset & Evaluation Approval:** Confirm excluding all three initial datasets from general training and treating the 20–50 image consent-based set strictly as an **exploratory university evaluation set**.
