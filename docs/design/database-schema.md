# Phase 3 — Database Schema Design (MongoDB Atlas + Mongoose)

> **Database Selection:** MongoDB Atlas (Free M0 Tier, 512 MB) with Mongoose ODM. Every private collection includes `userId` and is strictly queried with `{ userId: session.user.id }` to prevent cross-user data exposure.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    USERS ||--|| USER_PREFERENCES : "has one"
    USERS ||--o{ ANALYSIS_SESSIONS : "owns many"
    ANALYSIS_SESSIONS ||--|| FACE_ANALYSES : "contains"
    ANALYSIS_SESSIONS ||--|| HAIR_ANALYSES : "contains"
    ANALYSIS_SESSIONS ||--o{ RECOMMENDATIONS : "produces"
    ANALYSIS_SESSIONS ||--o{ TRYON_JOBS : "generates"
    ANALYSIS_SESSIONS ||--o{ FEEDBACK : "receives"
    STYLES ||--o{ RECOMMENDATIONS : "referenced by"
    STYLES ||--o{ TRYON_JOBS : "applied in"
    STYLES ||--o{ SAVED_STYLES : "bookmarked in"
    USERS ||--o{ SAVED_STYLES : "saves"
    USERS ||--o{ TRYON_JOBS : "owns"
    USERS ||--o{ FEEDBACK : "submits"
```

---

## 2. Collection Schemas (10 Collections)

### 2.1 `users`
Stores authentication identity, consent metadata, and daily AI usage counters.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `name` | `String` | Required, trimmed, 2–80 chars |
| `email` | `String` | Required, lowercase, **unique index** |
| `passwordHash` | `String` | Required, `bcryptjs` hash (cost ≥ 10), `select: false` |
| `role` | `String` | Enum: `"user" \| "admin"`, default `"user"` |
| `photoConsentAccepted` | `Boolean` | Default `false` |
| `photoConsentAt` | `Date` | Timestamp of explicit consent |
| `dailyQuota` | `Object` | `{ dateKey: "YYYY-MM-DD", analysisCount: Number, tryOnCount: Number }` |
| `createdAt` / `updatedAt` | `Date` | Mongoose timestamps |

### 2.2 `user_preferences`
1:1 normalized styling preferences for each user.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required, **unique index** |
| `groomingCategory` | `String` | Enum: `"men_hair_beard" \| "women_hair"`, default `"men_hair_beard"` |
| `maintenanceLevel` | `String` | Enum: `"low" \| "medium" \| "high"`, default `"medium"` |
| `styleVibe` | `String` | Enum: `"classic" \| "modern" \| "casual" \| "bold" \| "professional"` |
| `beardPreference` | `String` | Enum: `"none" \| "stubble" \| "short" \| "medium" \| "full" \| "open"` |
| `preferredLanguage` | `String` | Default `"en"` |
| `updatedAt` | `Date` | Mongoose timestamp |

### 2.3 `analysis_sessions` *(Analysis History)*
Unified parent record representing one end-to-end styling session, enabling fast paginated history and clean cascading deletion.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required |
| `sourceImageUrl` | `String` | Cloudinary HTTPS URL of resized selfie |
| `sourceImagePublicId` | `String` | Cloudinary `public_id` for signed server-side deletion |
| `status` | `String` | Enum: `"face_analyzed" \| "hair_analyzed" \| "confirmed" \| "recommended"` |
| `faceAnalysisId` | `ObjectId` | Ref `face_analyses` |
| `hairAnalysisId` | `ObjectId` | Ref `hair_analyses` |
| `topStyleName` | `String` | Denormalized summary for fast History search/listing |
| `confirmedFaceShape` | `String` | Denormalized summary for fast Dashboard stats & History filter |
| `createdAt` / `updatedAt` | `Date` | Mongoose timestamps |

### 2.4 `face_analyses`
Stores MediaPipe geometric proportions, estimated face shape, confidence, and user overrides.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required |
| `sessionId` | `ObjectId` | Ref `analysis_sessions`, required, unique |
| `qualityChecks` | `Object` | `{ faceCount: Number, yawDeg: Number, pitchDeg: Number, brightnessScore: Number, passed: Boolean }` |
| `ratios` | `Object` | `{ lengthToWidth: Number, foreheadToJaw: Number, cheekboneToJaw: Number, chinAngleDeg: Number }` |
| `estimatedFaceShape` | `String` | Enum: `"oval" \| "round" \| "square" \| "oblong" \| "heart" \| "diamond"` |
| `secondaryFaceShape` | `String` | Runner-up face shape for borderline cases |
| `confidence` | `Number` | `0.00` to `1.00` |
| `userCorrectedFaceShape` | `String` | Nullable; set if user overrides uncertain estimate |
| `modelVersion` | `String` | e.g., `"mediapipe-face-landmarker-v1 + geom-v1.0"` |
| `createdAt` | `Date` | Mongoose timestamp |

### 2.5 `hair_analyses`
Stores hair segmentation metrics, multimodal Vision LLM hair/beard estimates, and user confirmations.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required |
| `sessionId` | `ObjectId` | Ref `analysis_sessions`, required, unique |
| `segmentationCoverage` | `Number` | Hair mask pixel ratio (`0.00–1.00`) from MediaPipe |
| `aiEstimates` | `Object` | `{ hairTexture, hairLength, hairDensity, currentColor, beardPresence, beardLength, confidence }` |
| `userConfirmed` | `Object` | User-confirmed/corrected values used by recommendation engine |
| `wasCorrectedByUser` | `Boolean` | Default `false` |
| `modelVersion` | `String` | e.g., `"gemini-2.0-flash-prompt-v1"` |
| `createdAt` | `Date` | Mongoose timestamp |

### 2.6 `styles` *(Curated Style Catalogue)*
Seeded catalogue supporting Men's Hairstyles, Women's Hairstyles, and Beard Styles.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `slug` | `String` | Required, **unique index** (e.g., `"textured-crop-mid-fade"`) |
| `name` | `String` | Required (e.g., `"Textured Crop with Mid Fade"`) |
| `category` | `String` | Enum: `"men_hair" \| "women_hair" \| "beard"` |
| `description` | `String` | Concise style overview |
| `referenceImageUrl` | `String` | Curated clean reference visual URL |
| `suitableFaceShapes` | `String[]` | Compatible face shapes |
| `suitableTextures` | `String[]` | Compatible hair textures (`straight`, `wavy`, `curly`, `coily`) |
| `suitableLengths` | `String[]` | Required/compatible hair lengths (`short`, `medium`, `long`) |
| `suitableDensities` | `String[]` | Compatible densities (`thin`, `medium`, `thick`) |
| `maintenanceLevel` | `String` | Enum: `"low" \| "medium" \| "high"` |
| `styleVibes` | `String[]` | Tags (`classic`, `modern`, `casual`, `bold`, `professional`) |
| `pairedBeardSlugs` | `String[]` | Compatible beard style slugs (for `men_hair`) |
| `inpaintingPromptHint` | `String` | Controlled prompt phrase for virtual try-on |
| `barberSpec` | `Object` | `{ topStyle, topLength, sideStyle, fadeType, backStyle, beardDetails, stylingInstructions }` |

### 2.7 `recommendations`
Stores ranked hairstyle/beard results, grounded LLM explanations, and assembled Barber Reference Cards for a session.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required |
| `sessionId` | `ObjectId` | Ref `analysis_sessions`, required |
| `recommendationType` | `String` | Enum: `"hairstyle" \| "beard"` |
| `items` | `Array` | Ranked array of `{ styleId, rank, matchScore (0-100), scoreBreakdown, explanation, pairedBeardId?, barberCard }` |
| `explanationSource` | `String` | Enum: `"llm_grounded" \| "deterministic_fallback"` |
| `modelVersion` | `String` | Model & prompt version |
| `createdAt` | `Date` | Mongoose timestamp |

### 2.8 `tryon_jobs` *(Virtual Try-On Jobs)*
Tracks both instant hair-colour previews and Cloudflare Workers AI masked inpainting jobs.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required |
| `sessionId` | `ObjectId` | Ref `analysis_sessions`, required |
| `styleId` | `ObjectId` | Ref `styles`, nullable (for colour-only try-on) |
| `tryOnType` | `String` | Enum: `"hair_color" \| "hairstyle" \| "beard"` |
| `parameters` | `Object` | `{ targetColorHex?, intensity?, promptHint? }` |
| `status` | `String` | Enum: `"processing" \| "completed" \| "failed"` |
| `resultImageUrl` | `String` | Cloudinary HTTPS URL of preview |
| `resultImagePublicId` | `String` | Cloudinary `public_id` for deletion |
| `provider` | `String` | `"mediapipe-mask-recolor" \| "cloudflare-sd15-inpainting"` |
| `latencyMs` | `Number` | Measured execution time (useful for Stage 8 evaluation) |
| `isFavourite` | `Boolean` | Default `false` |
| `errorMessage` | `String` | Safe error summary if `status === "failed"` |
| `createdAt` | `Date` | Mongoose timestamp |

### 2.9 `saved_styles`
User bookmarks for hairstyles and beard styles (full CRUD).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required |
| `styleId` | `ObjectId` | Ref `styles`, required |
| `sessionId` | `ObjectId` | Ref `analysis_sessions`, optional (links to personalized Barber Card) |
| `notes` | `String` | Optional personal note (max 300 chars) |
| `createdAt` | `Date` | Mongoose timestamp |

### 2.10 `feedback`
Captures real user accuracy ratings ("Was this accurate?") for evaluation and continuous improvement.

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary key |
| `userId` | `ObjectId` | Ref `users`, required |
| `sessionId` | `ObjectId` | Ref `analysis_sessions`, required |
| `targetType` | `String` | Enum: `"face_analysis" \| "hair_analysis" \| "recommendation" \| "tryon"` |
| `wasAccurate` | `Boolean` | Required |
| `comment` | `String` | Optional, max 500 chars |
| `createdAt` | `Date` | Mongoose timestamp |

---

## 3. Indexes & Performance Strategy

| Collection | Index Definition | Purpose |
| :--- | :--- | :--- |
| `users` | `{ email: 1 }` *(unique)* | Fast login & duplicate email rejection |
| `user_preferences` | `{ userId: 1 }` *(unique)* | O(1) preference lookup per user |
| `analysis_sessions` | `{ userId: 1, createdAt: -1 }` | Fast paginated History & Dashboard queries (Guide Section 13) |
| `face_analyses` | `{ sessionId: 1 }` *(unique)*, `{ userId: 1, createdAt: -1 }` | Direct session lookup + user scoping |
| `hair_analyses` | `{ sessionId: 1 }` *(unique)*, `{ userId: 1, createdAt: -1 }` | Direct session lookup + user scoping |
| `styles` | `{ slug: 1 }` *(unique)*, `{ category: 1, maintenanceLevel: 1 }` | Fast catalogue filtering & recommendation candidate retrieval |
| `recommendations` | `{ sessionId: 1, recommendationType: 1 }`, `{ userId: 1, createdAt: -1 }` | Fast result page loading |
| `tryon_jobs` | `{ userId: 1, createdAt: -1 }`, `{ sessionId: 1 }`, `{ userId: 1, isFavourite: 1 }` | Fast Try-On history & Favourites tab |
| `saved_styles` | `{ userId: 1, styleId: 1 }` *(unique)*, `{ userId: 1, createdAt: -1 }` | Prevents duplicate bookmarks + fast listing |
| `feedback` | `{ userId: 1, sessionId: 1, targetType: 1 }` | Prevents duplicate spam + fast evaluation aggregation |
