# Phase 3 — REST API Design

> **Conventions:** All endpoints live under `app/api/**` (Next.js App Router Route Handlers). All request bodies are validated with **Zod**. Protected endpoints verify the Auth.js session server-side and scope every query by `userId`.  
> **Standard Error Format:** `{ "error": "Human-readable safe message", "code": "ERROR_CODE" }`  
> **Standard Status Codes:** `200 OK`, `201 Created`, `400 Bad Request` (validation), `401 Unauthorized`, `404 Not Found` (also returned when accessing another user's ID to avoid leaking existence), `413 Payload Too Large`, `429 Too Many Requests`, `502 Bad Gateway` (external AI provider failure).

---

## 1. Endpoint Summary Table

| Domain | Method | Endpoint | Auth | Rate Limit | Purpose |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | 5 / 15 min (IP) | Register new user (Zod + bcryptjs) |
| **Auth** | `POST` | `/api/auth/[...nextauth]` | Public | 10 / 15 min (IP) | Auth.js v5 login, logout, session |
| **Profile** | `GET` | `/api/profile` | User | Standard | Get current user profile, preferences & daily quota |
| **Profile** | `PATCH` | `/api/profile` | User | Standard | Update profile, preferences, or photo consent |
| **Profile** | `DELETE` | `/api/profile` | User | Standard | Permanently delete account + all DB records & Cloudinary images |
| **Uploads** | `POST` | `/api/uploads` | User | 15 / day | Validate & upload compressed selfie to Cloudinary; create session |
| **Face Analysis** | `POST` | `/api/analysis/face` | User | 15 / day | Score MediaPipe landmark ratios & save `face_analyses` |
| **Hair Analysis** | `POST` | `/api/analysis/hair` | User | 10 / day (AI) | Run Gemini Flash multimodal hair/beard analysis & save `hair_analyses` |
| **Session / Override** | `GET / PATCH / DELETE` | `/api/analysis/[id]` | User | Standard | Fetch full session, save user corrections, or delete session + image |
| **Recommendations** | `POST` | `/api/recommendations` | User | 10 / day (AI) | Weighted hairstyle ranking + grounded LLM explanations + Barber Card |
| **Beard Recs** | `POST` | `/api/recommendations/beards` | User | 10 / day (AI) | Weighted beard ranking + hair/beard pairings + explanations |
| **Catalogue** | `GET` | `/api/catalogue` | Public | Standard | Search/filter men's hairstyles, women's hairstyles, and beards |
| **Virtual Try-On** | `POST` | `/api/tryon` | User | 5 / day (AI) | Save instant colour mask preview or run Cloudflare SD 1.5 inpainting |
| **Virtual Try-On** | `PATCH / DELETE` | `/api/tryon/[id]` | User | Standard | Toggle `isFavourite` or delete try-on job + Cloudinary image |
| **History & Stats** | `GET` | `/api/history` | User | Standard | Paginated, searchable analysis history + dashboard summary metrics |
| **Saved Styles** | `GET / POST / DELETE` | `/api/saved` | User | Standard | List, bookmark, update notes, or remove saved styles |
| **Feedback** | `POST` | `/api/feedback` | User | 20 / day | Submit `"Was this accurate?"` feedback on an analysis or try-on |

---

## 2. Detailed Request & Response Examples

### 2.1 Authentication — `POST /api/auth/register`
**Request:**
```json
{
  "name": "Hamza Ahmed",
  "email": "hamza@example.com",
  "password": "StrongPassword123",
  "groomingCategory": "men_hair_beard"
}
```
**Response (`201 Created`):**
```json
{
  "user": {
    "id": "675a1f2c9b8d4e0012a34567",
    "name": "Hamza Ahmed",
    "email": "hamza@example.com",
    "role": "user"
  }
}
```
*Duplicate email returns `409 Conflict`:* `{ "error": "An account with this email already exists.", "code": "EMAIL_EXISTS" }`

---

### 2.2 User Profile & Preferences — `GET /api/profile` & `PATCH /api/profile`
**`PATCH /api/profile` Request:**
```json
{
  "name": "Hamza Ahmed",
  "photoConsentAccepted": true,
  "preferences": {
    "groomingCategory": "men_hair_beard",
    "maintenanceLevel": "low",
    "styleVibe": "modern",
    "beardPreference": "short"
  }
}
```
**Response (`200 OK`):**
```json
{
  "profile": {
    "id": "675a1f2c9b8d4e0012a34567",
    "name": "Hamza Ahmed",
    "email": "hamza@example.com",
    "photoConsentAccepted": true,
    "dailyQuota": { "dateKey": "2026-12-12", "analysisUsed": 2, "analysisLimit": 10, "tryOnUsed": 1, "tryOnLimit": 5 },
    "preferences": {
      "groomingCategory": "men_hair_beard",
      "maintenanceLevel": "low",
      "styleVibe": "modern",
      "beardPreference": "short"
    }
  }
}
```

---

### 2.3 Image Upload — `POST /api/uploads`
- **Content-Type:** `multipart/form-data` (`file`: JPG/PNG/WebP ≤ 5 MB, `consentConfirmed`: `"true"`).
- **Response (`201 Created`):**
```json
{
  "sessionId": "675a20109b8d4e0012a34580",
  "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/stylesense/u123/selfie_abc.jpg",
  "width": 960,
  "height": 1280
}
```

---

### 2.4 Face Analysis — `POST /api/analysis/face`
**Request (Client MediaPipe landmarks summary + quality checks):**
```json
{
  "sessionId": "675a20109b8d4e0012a34580",
  "qualityChecks": {
    "faceCount": 1,
    "yawDeg": 3.2,
    "pitchDeg": -1.8,
    "brightnessScore": 0.72
  },
  "ratios": {
    "lengthToWidth": 1.42,
    "foreheadToJaw": 1.12,
    "cheekboneToJaw": 1.18,
    "chinAngleDeg": 116.5
  }
}
```
**Response (`201 Created`):**
```json
{
  "faceAnalysisId": "675a20259b8d4e0012a34581",
  "estimatedFaceShape": "oval",
  "secondaryFaceShape": "oblong",
  "confidence": 0.82,
  "needsUserConfirmation": false,
  "ratios": {
    "lengthToWidth": 1.42,
    "foreheadToJaw": 1.12,
    "cheekboneToJaw": 1.18,
    "chinAngleDeg": 116.5
  }
}
```

---

### 2.5 Hair & Beard Analysis — `POST /api/analysis/hair`
**Request:**
```json
{
  "sessionId": "675a20109b8d4e0012a34580",
  "segmentationCoverage": 0.21
}
```
**Response (`201 Created`):**
```json
{
  "hairAnalysisId": "675a20399b8d4e0012a34582",
  "aiEstimates": {
    "hairTexture": "wavy",
    "hairLength": "medium",
    "hairDensity": "medium",
    "currentColor": "dark brown",
    "beardPresence": true,
    "beardLength": "stubble",
    "confidence": 0.78
  },
  "needsUserConfirmation": false,
  "modelVersion": "gemini-2.0-flash-hair-v1"
}
```

---

### 2.6 Save User Corrections — `PATCH /api/analysis/[id]`
**Request:**
```json
{
  "confirmedFaceShape": "oval",
  "confirmedHair": {
    "hairTexture": "wavy",
    "hairLength": "medium",
    "hairDensity": "thick",
    "beardPresence": true,
    "beardLength": "stubble"
  }
}
```
**Response (`200 OK`):** `{ "sessionId": "675a20109b8d4e0012a34580", "status": "confirmed", "wasCorrectedByUser": true }`

---

### 2.7 Hairstyle Recommendations — `POST /api/recommendations`
**Request:**
```json
{
  "sessionId": "675a20109b8d4e0012a34580",
  "category": "men_hair",
  "maintenanceLevel": "low",
  "styleVibe": "modern"
}
```
**Response (`201 Created`):**
```json
{
  "recommendationId": "675a20909b8d4e0012a34590",
  "explanationSource": "llm_grounded",
  "items": [
    {
      "rank": 1,
      "styleId": "67590011aa00000000000001",
      "name": "Textured Crop with Mid Fade",
      "matchScore": 94,
      "maintenanceLevel": "low",
      "explanation": "Balanced proportions on your oval face pair well with a textured crop that highlights natural wavy texture while keeping daily styling under 3 minutes.",
      "barberCard": {
        "topStyle": "Point-cut textured crop",
        "topLength": "2 to 2.5 inches",
        "sideStyle": "Clean taper into mid fade",
        "fadeType": "Mid skin fade (#0 to #2)",
        "backStyle": "Tapered natural neckline",
        "beardDetails": "Blend sideburns smoothly into short boxed stubble (4mm)",
        "stylingInstructions": "Work a pea-sized amount of matte clay into towel-dried hair."
      }
    }
  ]
}
```

---

### 2.8 Beard Recommendations — `POST /api/recommendations/beards`
**Request:**
```json
{
  "sessionId": "675a20109b8d4e0012a34580",
  "selectedHairstyleId": "67590011aa00000000000001",
  "beardPreference": "short",
  "maintenanceLevel": "low"
}
```
**Response (`201 Created`):**
```json
{
  "recommendationId": "675a20a59b8d4e0012a34591",
  "items": [
    {
      "rank": 1,
      "styleId": "67590022bb00000000000003",
      "name": "Short Boxed Beard",
      "matchScore": 91,
      "compatibleWithSelectedHairstyle": true,
      "explanation": "Adds subtle jawline definition without elongating your oval proportions and blends cleanly into a mid fade."
    }
  ]
}
```

---

### 2.9 Virtual Try-On — `POST /api/tryon`
**Request (Hairstyle or Beard Inpainting):**
```json
{
  "sessionId": "675a20109b8d4e0012a34580",
  "styleId": "67590011aa00000000000001",
  "tryOnType": "hairstyle",
  "maskImageBase64": "data:image/png;base64,iVBORw0KGgo..."
}
```
*(For `tryOnType: "hair_color"`, the browser performs instant mask recoloring and optionally submits the saved preview image + `targetColorHex`.)*

**Response (`201 Created`):**
```json
{
  "tryOnId": "675a21009b8d4e0012a345a0",
  "status": "completed",
  "provider": "cloudflare-sd15-inpainting",
  "resultImageUrl": "https://res.cloudinary.com/demo/image/upload/v1/stylesense/u123/tryon_xyz.png",
  "latencyMs": 6420,
  "disclaimer": "AI simulation preview — actual barber/salon results may vary."
}
```

---

### 2.10 History & Dashboard Stats — `GET /api/history?page=1&limit=10&q=oval`
**Response (`200 OK`):**
```json
{
  "stats": {
    "totalAnalyses": 4,
    "savedStylesCount": 6,
    "favouriteTryOnsCount": 2,
    "mostFrequentFaceShape": "oval"
  },
  "pagination": { "page": 1, "limit": 10, "total": 4, "totalPages": 1 },
  "sessions": [
    {
      "id": "675a20109b8d4e0012a34580",
      "sourceImageUrl": "https://res.cloudinary.com/.../selfie_abc.jpg",
      "confirmedFaceShape": "oval",
      "topStyleName": "Textured Crop with Mid Fade",
      "createdAt": "2026-12-12T18:10:00.000Z"
    }
  ]
}
```

---

### 2.11 Saved Styles — `POST /api/saved` & `DELETE /api/saved?styleId=...`
**Request (`POST /api/saved`):** `{ "styleId": "67590011aa00000000000001", "sessionId": "675a20109b8d4e0012a34580", "notes": "Ask for #1.5 on sides" }`  
**Response (`201 Created`):** `{ "savedId": "675a21209b8d4e0012a345b0", "styleId": "67590011aa00000000000001" }`

---

### 2.12 Accuracy Feedback — `POST /api/feedback`
**Request:** `{ "sessionId": "675a20109b8d4e0012a34580", "targetType": "recommendation", "wasAccurate": true, "comment": "Face shape and wavy texture were spot on." }`  
**Response (`201 Created`):** `{ "feedbackId": "675a21409b8d4e0012a345c0", "recorded": true }`
