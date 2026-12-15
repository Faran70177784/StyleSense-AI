# StyleSense AI — Database Schema

StyleSense AI uses MongoDB Atlas with Mongoose ODM (`models/`). All user-owned records include `userId` (`ObjectId` ref `User`), timestamps, and server-side ownership filters on every query.

## Collections (14 Models)

| Model | Purpose | Key Fields & Indexes |
|---|---|---|
| `User` | Accounts & auth | `email` (unique), `passwordHash` (bcryptjs), `role` (`user` \| `admin`), `photoConsentAccepted`, `dailyQuota` |
| `UserPreference` | Onboarding & styling preferences | `userId` (unique), `groomingCategory`, `preferredLength`, `hairTexture`, `hairDensity`, `maintenanceLevel`, `styleVibe`, `beardPreference`, `desiredOutcome`, `onboardingCompleted` |
| `AnalysisSession` | Orchestrates one portrait workflow | `userId`, `sourceImageUrl`, `sourceImagePublicId`, `status`, `faceAnalysisId`, `hairAnalysisId`, `confirmedFaceShape`; index `(userId, createdAt)` |
| `FaceAnalysis` | Geometric proportion analysis | `userId`, `sessionId` (unique), `qualityChecks` (`faceCount`, `yawDeg`, `pitchDeg`, `brightnessScore`, `sharpnessScore`, `passed`), `ratios`, `estimatedFaceShape` (incl. `inconclusive`), `confidence` (heuristic quality), `userCorrectedFaceShape` |
| `HairAnalysis` | Hair & beard profile | `userId`, `sessionId` (unique), `segmentationCoverage`, `aiEstimates`, `userConfirmed`, `wasCorrectedByUser` |
| `Style` | Hairstyle & beard catalogue | `slug` (unique), `name`, `category` (`men_hair` \| `women_hair` \| `beard`), `suitableFaceShapes`, `suitableTextures`, `suitableLengths`, `suitableDensities`, `maintenanceLevel`, `stylingDifficulty`, `groomingFrequency`, `potentialLimitations`, `barberSpec` |
| `Recommendation` | Persisted ranked results | `userId`, `sessionId`, `category`, `items[]` (styleId, rank, matchScore, explanation), `explanationSource` |
| `TryOnJob` | Saved virtual try-on previews | `userId`, `sessionId`, `styleId`, `tryOnType`, `provider` (`mediapipe-mask-recolor` \| `cloudflare-flux2-klein-4b`), `resultImageUrl`, `resultImagePublicId`, `isFavourite` |
| `SavedStyle` | User favourite styles | `userId`, `styleId`, `sessionId`, `notes`; unique compound `(userId, styleId)` |
| `BarberCard` | Saved Barber Reference Cards | `userId`, `sessionId`, `hairstyleName`, `beardStyleName`, `topStyle`, `topLength`, `sideStyle`, `fadeType`, `backStyle`, `stylingInstructions`, `barberNotes` |
| `Feedback` | Accuracy & usefulness feedback | `userId`, `sessionId`, `targetType`, `wasAccurate`, `comment` |
| `ConsentRecord` | 4-part granular consent ledger | `userId`, `sessionId`, `processForAnalysis`, `storeImageForHistory`, `externalGenerativePreview`, `academicEvaluationUse`, `withdrawnAt` |
| `ContactMessage` | Public contact form inbox | `name`, `email`, `subject`, `message`, `status` (`new` \| `reviewed` \| `resolved`) |
| `RateLimit` | Persistent serverless rate limiter | `key` (unique), `count`, `expiresAt` (TTL index `expireAfterSeconds: 0`) |

## Cascading Deletion

`DELETE /api/profile` deletes stored Cloudinary assets (`AnalysisSession.sourceImagePublicId`, `TryOnJob.resultImagePublicId`) and cascades deletion across `ConsentRecord`, `BarberCard`, `Feedback`, `SavedStyle`, `TryOnJob`, `Recommendation`, `HairAnalysis`, `FaceAnalysis`, `AnalysisSession`, `UserPreference`, and `User`.
