# Phase 6 — Functional, Security & UX Test Cases

> **Academic Integrity Rule:** No passing results are fabricated. Tests executed against the running build or automated test suites are marked **`Pass`** (or **`Fail → Fixed → Pass`**). Tests requiring live `.env.local` cloud credentials (MongoDB Atlas, Cloudinary, Gemini, Cloudflare) or manual real-user devices are honestly marked **`Pending Live Env`**.

---

## 1. Automated & Local Build Verification (`TC-01` – `TC-14`)

| ID | Module | Test Case | Expected Result | Actual Result | Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | Public UI | Load `/`, `/login`, `/register`, `/privacy`, `/catalogue/hairstyles`, `/catalogue/beards` | HTTP `200`, clean render, zero console errors | All returned HTTP `200` on `next start` | **Pass** |
| **TC-02** | Catalogue API | `GET /api/catalogue` without DB configured | Returns 22 curated men's/women's/beard styles safely | HTTP `200`, 22 styles returned | **Pass** |
| **TC-03** | Security (Auth) | `GET /api/profile` & `POST /api/uploads` unauthenticated | HTTP `401 Unauthorized` | Both returned HTTP `401` | **Pass** |
| **TC-04** | Image Validation | Upload renamed `.pdf` masquerading as `.jpg` | Rejected via magic bytes; zero AI/storage call | `hasValidImageMagicBytes` returned `false` | **Pass** |
| **TC-05** | Image Validation | Upload corrupted/truncated PNG buffer | Rejected cleanly before storage | `getImageDimensionsFromBuffer` returned `null` | **Pass** |
| **TC-06** | Image Validation | Read exact PNG dimensions (`640×800`) | Returns `{ width: 640, height: 800 }` | Matched `{ width: 640, height: 800 }` | **Pass** |
| **TC-07** | Face Quality | 0 faces, 2 faces, or 35° head tilt | Rejected with clear user-facing retake message | `validateFaceQuality` returned `passed: false` | **Pass** |
| **TC-08** | Face Analysis | Estimate 6 canonical face shapes | Returns exact expected shape + disclaimer | 6/6 canonical profiles matched | **Pass** |
| **TC-09** | Face Confidence | Compare straight frontal vs. 17° tilt + dim light | Confidence penalized on tilted/dim input | Tilted confidence < straight confidence | **Pass** |
| **TC-10** | Hair/Beard Zod | Validate valid & invalid enum JSON outputs | Valid passes; invalid enum rejected | `HairBeardAIOutputSchema` behaved as expected | **Pass** |
| **TC-11** | Recommendations | Rank men's hairstyles, women's hairstyles, & coordinated beards | Sorted descending by multi-factor score (0–100) | Men (97%), Women (97%), Beard pairing (100%) | **Pass** |
| **TC-12** | AI Explanations | Grounded explanation Zod schema & slug allowlist | Rejects malformed JSON & filters unknown slugs | Schema validated; allowlist enforced in `lib/ai.ts` | **Pass** |
| **TC-13** | Virtual Try-On | Call Cloudflare provider with no API keys set | Graceful `TRYON_NOT_CONFIGURED` (`503`), no crash | Caught `TryOnProviderError("TRYON_NOT_CONFIGURED")` | **Pass** |
| **TC-14** | Security (Static) | Scan `app/`, `components/`, `lib/` for `NEXT_PUBLIC_` secrets & `dangerouslySetInnerHTML` | Zero violations | 0 violations found | **Pass** |

---

## 2. Live Cloud-Backed & Manual User Test Cases (`TC-15` – `TC-24`)

*(Execute once `.env.local` or Vercel Environment Variables are populated with MongoDB Atlas, Cloudinary, Gemini, and Cloudflare free-tier keys.)*

| ID | Module | Test Case | Expected Result | Status |
| :---: | :--- | :--- | :--- | :---: |
| **TC-15** | Auth | Register new user, log out, log back in, refresh `/dashboard` | Account created (`201`), session persists across reload | **Pending Live Env** |
| **TC-16** | Auth | Register with existing email | HTTP `409` with clear message `"An account with this email already exists."` | **Pending Live Env** |
| **TC-17** | IDOR Security | Log in as User B, request `GET /api/analysis/<UserA_ID>` | HTTP `404 Not Found` (zero cross-user data leak) | **Pending Live Env** |
| **TC-18** | Profile & Delete | Update preferences; delete single session; delete full account | DB records & Cloudinary assets removed cleanly | **Pending Live Env** |
| **TC-19** | Live Upload + CV | Upload front-facing selfie on `/analyze` with consent checked | MediaPipe extracts 478 landmarks + hair mask; saves Cloudinary image & FaceAnalysis | **Pending Live Env** |
| **TC-20** | Live Hair/Beard AI | Run `POST /api/analysis/hair` with Gemini Flash key | Returns Zod-validated texture/length/density/beard JSON; increments daily quota | **Pending Live Env** |
| **TC-21** | Live Try-On | Hair-colour instant mask preview + Cloudflare SD 1.5 inpainting | Renders before/after slider; saves `TryOnJob` & latency | **Pending Live Env** |
| **TC-22** | Saved & History | Bookmark style, view `/saved`, paginate/search `/history`, submit feedback | All CRUD & feedback persist across logout/login | **Pending Live Env** |
| **TC-23** | Responsive UX | Test on 360 px mobile viewport + laptop in Chrome & Edge + Slow 3G throttling | Zero horizontal scroll; clean loading/empty/error states | **Pending Manual Device Test** |
| **TC-24** | Real User Testing | Observe 5 real target users using the live Vercel deployment | Capture confusion points & usability fixes (Guide Stage 8) | **Pending Live Vercel Deploy** |
