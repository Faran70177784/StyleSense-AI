# StyleSense AI — Technology Decision Matrix (Final Corrected Edition)

> **Governance Rule:** Every entry below is a **researched candidate** classified strictly as **Recommended**, **Conditional**, **Not Recommended**, or **Requires Further Testing**. **No candidate becomes an approved production dependency until formally approved by the project owner.**

---

## 1. Full-Stack, Hosting, Database, Auth & Storage Candidates

| Layer | Candidate Technology | Classification | Approval Status | Verified Zero-Budget Terms | Commercial Readiness | Key Condition / Rationale |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **Framework** | **Next.js (App Router) + React + TypeScript** | **Recommended** | Candidate (Pending Approval) | MIT / Apache 2.0 (\$0) | Ready | Path A single-repo Node.js full-stack; watch 4.5 MB Vercel payload cap. |
| **Styling** | **Tailwind CSS** | **Recommended** | Candidate (Pending Approval) | MIT (\$0) | Ready | Clean mobile-first (`360 px`) responsive UI. |
| **Validation** | **Zod** | **Recommended** | Candidate (Pending Approval) | MIT (\$0) | Ready | Validates all API inputs & AI JSON outputs; always set `.max()` bounds. |
| **Hosting** | **Vercel (Hobby Plan)** | **Conditional** | Candidate (Pending Approval) | Free (non-commercial only); **opted in to AI training by default** (must opt out); **4.5 MB** body cap | **Not Commercial-Ready on Hobby** (Requires Pro \$20+/mo or alternative host) | Acceptable for university project *only* after opting out of AI Model Training and using synthetic/consented test photos. |
| **Database** | **MongoDB Atlas (M0) + Mongoose** | **Recommended** | Candidate (Pending Approval) | Free 512 MB (uncompressed BSON+indexes), 500 conns, 100 ops/s, **30-day idle pause** | Ready (upgrade to Flex/M10+) | Natural fit for nested AI JSON; requires serverless connection caching & keep-alive before grading. |
| **Database (Alt)** | **PostgreSQL + Prisma** | **Conditional** | Alternative Candidate | Open-source (managed free tiers capped) | Ready | Solid relational alternative if owner prefers SQL over MongoDB. |
| **Auth** | **Auth.js + `bcryptjs`** | **Recommended** | Candidate (Pending Approval) | ISC / MIT (\$0, no MAU cap) | Ready | Full ownership of user data in DB, zero vendor lock-in. |
| **Auth (Alt)** | **Clerk** | **Conditional** | Alternative Candidate | Freemium SaaS (MAU cap) | Paid at scale | Faster initial setup, but vendor lock-in & MAU billing cliff. |
| **Image Storage** | **Cloudinary (Free Plan)** | **Recommended** | Candidate (Pending Approval) | 25 rolling 30-day credits (soft cap, no credit card) | **Permits commercial use** (upgrade / R2 at scale) | Built-in resizing + server-side signed deletion for user privacy. |

---

## 2. Computer Vision, AI & Virtual Try-On Candidates

| Layer | Candidate Technology | Classification | Approval Status | Verified Zero-Budget Terms | Commercial Readiness | Key Condition / Rationale |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **Face Detection** | **MediaPipe Face Detector (`BlazeFace`)** | **Recommended** | Candidate (Pending Approval) | Apache 2.0 (\$0, client WASM) | Ready | Short-range selfie optimized; degrades on distance/occlusions. |
| **Face Landmarks** | **MediaPipe Face Landmarker (478 pts)** | **Recommended** | Candidate (Pending Approval) | Apache 2.0 (\$0, client WASM) | Ready (with User Correction Gate) | Not universally accurate under beards/bangs/angles; must pair with user override. |
| **Hair Segmentation** | **MediaPipe Hair Segmenter (`hair_segmenter.tflite`)** | **Conditional** | Candidate (Pending Approval) | Apache 2.0 (\$0, client WASM) | Ready (within selfie limits) | Selfie-only (≤ 1.5 m); struggles with braids, mohawks, flyaways, and headwear. |
| **Hair Colour Preview** | **Custom Canvas Hair-Mask Recolouring** | **Conditional** | Candidate (Pending Approval) | Custom code (\$0) | Ready | Not a MediaPipe model; visual quality depends on Hair Segmenter mask accuracy. |
| **Face-Shape Estimation** | **Geometric Proportion Engine (TypeScript)** | **Recommended** | Candidate (Pending Approval) | Custom code (\$0) | Ready (needs real-photo calibration) | Explainable, gender-inclusive, paired with confidence & user override. |
| **Recommendations** | **Deterministic Weighted Ranker (Node.js)** | **Recommended** | Candidate (Pending Approval) | Custom code (\$0) | Ready | Transparent 5-factor scoring over curated catalogue; zero hallucination risk. |
| **AI Explanations & Optional Vision** | **Google Gemini Flash (Free Tier)** | **Conditional** | Candidate (Pending Approval) | Free multimodal input + JSON (no image output); **Google may train on Free Tier inputs** | **Requires Paid Tier** (disables model training) | **Never mandatory for real customer photos on Free Tier**; keep strictly separate from image generation; deterministic fallback required. |
| **Virtual Try-On (Legacy)** | **Cloudflare Workers AI — SD 1.5 Inpainting** | **Not Recommended** | Rejected by Audit | 10k Neurons/day — **DEPRECATED (Nov 2026)** | **Not Ready** | Deprecated model; vanilla SD 1.5 causes identity drift & beard bleeding. |
| **Virtual Try-On (Exp 1)** | **Cloudflare Workers AI — FLUX.2 Klein 4B** | **Requires Further Testing** | Experimental Candidate | 10k Neurons/day free (5.37 in / 26.05 out per 512 tile); Zero Data Retention | **Apache 2.0** upstream | Multi-reference `multipart/form-data` (`< 512×512` inputs); **no mask inpainting confirmed**; must benchmark hair/beard identity preservation. |
| **Virtual Try-On (Exp 2)** | **Cloudflare Workers AI — FLUX.2 Klein 9B / Dev** | **Not Recommended** *(commercial)* / **Requires Further Testing** | Experimental Candidate | 10k Neurons/day free (high Neuron burn: ~2–7 edits/day) | **FLUX Non-Commercial License** | Commercial license restriction + high Neuron consumption on Free Tier. |
| **Virtual Try-On (Alt)** | **HairFastGAN (HF Spaces)** | **Requires Further Testing** | Research Candidate | Public ZeroGPU Space (queue delays); GPU paid | Hair-only (**no beards**) | Strong head-hair transfer, but no beard support and unreliable public queues. |
| **Virtual Try-On (Commercial)** | **Paid FLUX Kontext / Gemini Paid Image Edit** | **Conditional** | Future Commercial Candidate | **Paid only** (~\$0.03–\$0.05/image) | **Recommended for Commercial Pro Tier** | Out of scope for \$0 MVP; strongest path for paid commercial tier. |
| **CV (Alt)** | **OpenCV (C++/Python)** | **Not Recommended** *(V1)* | Not Selected | Apache 2.0 (\$0) | Ready (if microservice added) | Unnecessary Python server complexity for V1. |

---

## 3. Dataset Candidates

| Dataset | Classification | Verified Limitations & License |
| :--- | :---: | :--- |
| **`niten19/face-shape-dataset`** | **Not Recommended** *(general training)* / **Conditional** *(female benchmark)* | 5,000 images, CC0, **100% female celebrities (0% male faces)**. |
| **`UniqueData/facial-hair-classification-dataset`** | **Not Recommended** | **44-image sample**, binary only, paid commercial license required. |
| **`tapakah68/matting-hairfaces`** | **Not Recommended** | Slug unverified publicly; publisher's sets typically non-commercial. |
| **Exploratory 20–50 Image Consented Set** | **Conditional** *(university eval only)* | Exploratory academic benchmark only — **not sufficient evidence of broad demographic generalization**; commercial launch requires a much larger balanced dataset. |
