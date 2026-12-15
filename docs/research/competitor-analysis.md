# Phase 1 — Competitor & Alternative Analysis

> **Methodology & Academic Integrity Notice:** Capabilities and pricing below reflect publicly verifiable information from Google Play listings, product websites, and public reviews as of research date. Where exact pricing or internal algorithms are not publicly disclosed, they are explicitly marked as *Not publicly verified*. **Face Shape Dataset** is a research dataset (covered in `dataset-research.md`), not a competitor.

---

## 1. Competitors & Alternatives Investigated (6 Alternatives)

### 1.1 BeardStyle AI (Supplied Competitor 1)
- **Platform / Link:** Android — Google Play (`com.aisoftwares.beardstyleai`)
- **Verified Capabilities:**
  - Virtual AI beard try-on using an uploaded photo or device camera.
  - Variety of beard presets (short stubble, trimmed, full, sharp modern styles).
  - Simple UI with saving and sharing of generated previews.
  - Privacy note states camera/photo access is used only to generate requested previews and photos are not sold.
- **Pricing:** Free to install; exact in-app purchase / subscription tiers *not publicly verified* without installing on an Android device.
- **Limitations:**
  - **Beard-only scope:** No hairstyle recommendations, no women's category, and no coordinated hairstyle + beard pairing.
  - **No explainable analysis:** Focuses on visual filter previews rather than facial landmark analysis, hair texture/density consideration, or written reasoning.
  - **Mobile-only (Android):** No cross-platform web app or persistent cross-device dashboard.
  - **No barber reference card:** Generates an image only, without structured trimming/guard/styling instructions.

### 1.2 Man AI Hairstyle Photo Editor / AI Haircut Application (Supplied Competitor 2)
- **Platform / Link:** Android — Google Play (`com.sobkhobor.haircut`, also listed under *Man Ai Hairstyle Photo Editor* / *SnapArt Pro Ai Photo Editor* by `kobecodder` / `Gtech It Solutions`).
- **Verified Capabilities:**
  - Grooming photo editor primarily targeting men.
  - Offers face-shape detection, virtual AI hairstyle try-on, hair colour editing, beard/mustache overlays, and accessory overlays.
- **Pricing:** Free to install (typically ad-supported / freemium); exact in-app purchase tiers *not publicly verified*.
- **Limitations:**
  - **Men-focused photo editor:** Lacks structured women's hairstyle support and preference-driven recommendation ranking.
  - **Sticker/overlay feel vs. advisory workflow:** Designed primarily as a casual photo editor rather than a structured styling consultation platform with confidence scores, user correction of uncertain AI results, or maintenance-aware recommendations.
  - **No barber instruction output** and no persistent web-based history/dashboard.

### 1.3 YouCam Makeup (Perfect Corp)
- **Platform:** iOS, Android, and limited web tools.
- **Verified Capabilities:**
  - Real-time AR hair colour try-on and generative AI hairstyle previews alongside a large beauty/makeup suite.
- **Pricing (Verifiable):**
  - Freemium with ads and a consumable credit system (e.g., ~5 free starter credits; AI hairstyle try-ons consume ~2 credits per generation).
  - Paid **YouCam Premium** subscription (~US\$8–\$10/month or ~US\$35–\$60/year depending on region/store).
- **Limitations:**
  - **Strict credit/paywall wall:** Free users run out of AI hairstyle trials after 2–3 tries; free exports may carry watermarks.
  - **Makeup-first positioning:** Men's grooming, beard styling, and barber reference workflows are largely absent.
  - **No explainable face-proportion + maintenance recommendation engine.**

### 1.4 FaceApp
- **Platform:** iOS and Android.
- **Verified Capabilities:**
  - Widely known for high-realism neural portrait editing, including single-tap hairstyles, bangs, length adjustments, hair colour, and beard filters.
- **Pricing (Verifiable):**
  - Free tier with basic adjustments, limited preset styles, ads, and prominent watermarks.
  - **FaceApp Pro** subscription (~US\$5–\$10/month or ~US\$30–\$50/year depending on region/store).
- **Limitations:**
  - **Paywalled styles & watermarks:** Most realistic hairstyles and beards require FaceApp Pro.
  - **Zero advisory intelligence:** Does not analyse face shape, hair texture, density, or lifestyle preferences; does not explain *why* a cut suits the user.
  - **No barber/salon reference card** and no structured styling history or comparison dashboard.

### 1.5 General-Purpose AI (e.g., ChatGPT / Gemini Chat + AI Image Editors)
- **Platform:** Web and mobile apps.
- **Verified Capabilities:**
  - A user can upload a selfie and ask in natural language: *"What haircut suits my face?"* or request an edited image (on paid/image-enabled tiers).
- **Pricing:** Free tiers for text/multimodal chat (with daily caps); paid tiers (e.g., ~US\$20/month) for higher limits and advanced image editing.
- **Limitations (Why StyleSense AI Passes the University Guide's "ChatGPT Test"):**
  - **No objective geometric measurement:** General chat LLMs guess face shape qualitatively from pixels without computing reproducible facial landmark proportions or displaying confidence scores.
  - **Unstructured prose:** Outputs walls of generic text rather than a ranked, filterable catalogue of styles tied to user preferences (maintenance, texture, length, beard compatibility).
  - **No user-correctable pipeline:** Cannot interactively correct uncertain hair texture/density estimates and immediately re-rank recommendations.
  - **No persistent grooming dashboard, history, or barber reference card:** Chats get buried; there is no structured before/after gallery, saved favourites, or printable/mobile Barber Reference Card.

### 1.6 Manual Barber / Salon Consultation & Social Media Browsing (Baseline)
- **How It Works Today:** Browsing Instagram/TikTok/Pinterest for inspiration photos and discussing verbally with a barber or stylist in the chair.
- **Cost:** Free to browse; financial cost is the haircut itself (plus regret cost if the cut fails).
- **Limitations:**
  - **Zero preview before cutting:** Impossible to see the style on your own face until after the scissors touch your hair.
  - **High mismatch rate:** Models on social media rarely share the user's face shape, hairline, or hair texture.
  - **Communication gap:** Everyday clients lack technical barbering vocabulary (fade height, guard numbers, taper, neckline).

---

## 2. Competitive Comparison Matrix

| Feature / Capability | BeardStyle AI | AI Haircut App | YouCam Makeup | FaceApp | General AI (ChatGPT) | Manual Barber | **StyleSense AI (Planned)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Responsive Web App (No Install)** | No | No | Limited | No | Yes | N/A | **Yes** |
| **Men's & Women's Hairstyles** | No (Beard only) | Mostly Men | Mostly Women | Both | Text only | Yes | **Yes** |
| **Coordinated Hairstyle + Beard** | No | Separate overlays | No | Separate filters | Generic text | Verbal | **Yes** |
| **Landmark-Based Face Analysis + Confidence** | No | Basic (unexplained) | No | No | Qualitative guess | Subjective | **Yes (MediaPipe)** |
| **User Correction of Uncertain Analysis** | No | No | No | No | Re-prompting | Verbal | **Yes** |
| **Explainable Ranked Recommendations** | No | No | No | No | Unstructured text | Verbal | **Yes (Structured UI)** |
| **Virtual Try-On (Before/After)** | Beard only | Yes (overlays) | Credit-walled | Paywalled | Limited/Paid | No | **Yes (Free-tier / Hybrid)** |
| **Barber / Salon Reference Card** | No | No | No | No | No | No | **Yes** |
| **Persistent Dashboard & History** | Local save | Local save | Account/Cloud | Local save | Chat scroll | Memory | **Yes (DB-backed)** |
| **Zero-Budget / Free Access (MVP)** | Freemium | Freemium/Ads | Credit wall | Pro Paywall | Rate-limited | Free | **Free (Daily Quota)** |

---

## 3. Key Market Gap Identified

Existing competitors split into two disconnected extremes:
1. **Filter / Photo-Editor Apps** (*BeardStyle AI*, *AI Haircut App*, *FaceApp*, *YouCam*) let users apply visual effects—often behind aggressive paywalls, ads, or watermarks—but provide **no transparent facial/hair analysis, no preference-aware recommendation reasoning, no coordinated hairstyle + beard pairing, and no actionable barber instructions**.
2. **General AI Chatbots** (*ChatGPT*) give unstructured text advice without measurable landmark analysis, interactive preference filtering, structured before/after galleries, or persistent grooming records.

**StyleSense AI's Gap:** A single, responsive, explainable web platform that bridges **measurable facial & hair analysis → transparent, user-correctable ranked recommendations (hair + beard) → virtual preview → actionable Barber/Salon Reference Card**, all backed by persistent user history.
