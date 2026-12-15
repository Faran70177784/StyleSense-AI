# Phase 3 — Mobile-First Wireframes (15 Screens)

> **Design Principles:** Mobile-first (`360 px` base width), clean typography, high accessible contrast, generous whitespace, zero unnecessary decorative animations, and explicit **Loading / Empty / Error** states on every data screen.  
> **Responsive Scaling:** On tablet (`≥ 768 px`) and desktop (`≥ 1024 px`), bottom navigation transitions to a top navigation bar / sidebar, and stacked single-column cards expand into 2- and 3-column grids.

---

## Navigation Shell

- **Public Pages (`/`, `/login`, `/register`):** Minimal top header (`StyleSense AI` logo + `Log In` / `Get Started` buttons).
- **Authenticated Mobile Shell (`360 px`):** Sticky top header (page title + profile avatar) + fixed bottom tab bar (`Dashboard`, `Analyze`, `Catalogue`, `Saved`, `History`).
- **Authenticated Desktop Shell (`≥ 1024 px`):** Left sidebar (`240 px`) with navigation links + daily AI quota meter + main content area (`max-w-6xl`).

---

## Screen 1 — Landing Page (`/`)
*(Must communicate what the app does, who it is for, and how to start within 10 seconds.)*

```text
+--------------------------------------+
| StyleSense AI      [Log In] [Start]  |
+--------------------------------------+
|  YOUR FACE. YOUR STYLE. CONFIDENCE.  |
|                                      |
|  AI Hairstyle, Beard & Barber Guide  |
|  Analyse your face & hair, preview   |
|  styles, and get a Barber Reference  |
|  Card before your next haircut.      |
|                                      |
|  [ Start Free Analysis -> ]          |
|  [ Browse Style Catalogue ]          |
|                                      |
|  +--------------------------------+  |
|  |   [Before / After Preview UI]  |  |
|  +--------------------------------+  |
|                                      |
|  How It Works (3 Steps)              |
|  1. Upload Selfie (Private & Safe)   |
|  2. Face & Hair AI + Your Control    |
|  3. Try-On + Barber Reference Card   |
|                                      |
|  Footer: Privacy Policy | Terms      |
+--------------------------------------+
```
*Desktop:* 2-column hero (text left, interactive sample preview right), 3-column "How It Works" cards.

---

## Screen 2 — Registration (`/register`)

```text
+--------------------------------------+
| <- Back               StyleSense AI  |
+--------------------------------------+
|  Create Your Account                 |
|  Save analyses, previews & cards.    |
|                                      |
|  Full Name                           |
|  [ Hamza Ahmed                    ]  |
|                                      |
|  Email Address                       |
|  [ hamza@example.com              ]  |
|                                      |
|  Password (min 8 characters)         |
|  [ ****************               ]  |
|                                      |
|  Primary Grooming Category           |
|  (•) Men's Hair & Beard              |
|  ( ) Women's Hairstyles              |
|                                      |
|  [      Create Account ->         ]  |
|                                      |
|  Already have an account? [Log In]   |
+--------------------------------------+
```
*States:* Inline field validation errors; duplicate email warning; button spinner during submission.

---

## Screen 3 — Login (`/login`)

```text
+--------------------------------------+
| <- Back               StyleSense AI  |
+--------------------------------------+
|  Welcome Back                        |
|  Log in to access your dashboard.    |
|                                      |
|  Email Address                       |
|  [ hamza@example.com              ]  |
|                                      |
|  Password                            |
|  [ ****************               ]  |
|                                      |
|  [           Log In ->            ]  |
|                                      |
|  New to StyleSense AI? [Register]    |
+--------------------------------------+
```
*States:* Generic auth error ("Invalid email or password") to avoid leaking account existence; rate-limit notice on repeated failures.

---

## Screen 4 — User Dashboard (`/dashboard`)

```text
+--------------------------------------+
| StyleSense AI             [Settings] |
+--------------------------------------+
|  Hi, Hamza                           |
|  Daily AI Quota: 2 / 10 Analyses     |
|                                      |
|  [ + Start New Face & Hair Analysis ]|
|                                      |
|  +---------------+ +---------------+ |
|  | Analyses: 4   | | Saved: 6      | |
|  | Latest: Oval  | | Try-Ons: 3    | |
|  +---------------+ +---------------+ |
|                                      |
|  [ Mini Chart: Style Preferences /   |
|    Confidence & Saved Breakdown ]    |
|                                      |
|  Recent Analyses           [View All]|
|  +--------------------------------+  |
|  | [Img] Oval · Wavy · 84% conf   |  |
|  |       12 Dec · [Open Results]  |  |
|  +--------------------------------+  |
|                                      |
|  [Dash] [Analyze] [Cat] [Saved] [His]|
+--------------------------------------+
```
*Empty State (New User):* Friendly card — *"No analyses yet. Upload a clear front-facing photo to get your first personalized hairstyle and beard recommendations."* + primary CTA button.

---

## Screen 5 — Photograph Upload (`/analyze`)

```text
+--------------------------------------+
| <- Dashboard      Step 1 of 3: Photo |
+--------------------------------------+
|  Upload a Front-Facing Photo         |
|                                      |
|  Photo Tips:                         |
|  • Good even lighting                |
|  • Face camera straight on           |
|  • Pull hair back from forehead      |
|                                      |
|  +--------------------------------+  |
|  |                                |  |
|  |     [ Tap to Upload / Camera ] |  |
|  |      JPG, PNG, WebP (<= 5 MB)  |  |
|  |                                |  |
|  +--------------------------------+  |
|                                      |
|  [x] I consent to StyleSense AI      |
|      processing my photo for styling |
|      analysis. Photos are never used |
|      for AI training. [Privacy]      |
|                                      |
|  [   Run Face & Hair Analysis ->  ]  |
+--------------------------------------+
```
*States:* Disabled CTA until consent checked + valid photo selected; instant client-side error for non-image / oversized files; MediaPipe quality check warning if 0 or >1 faces detected or head tilted.

---

## Screen 6 — Face Analysis (`/analyze/[id]` — Step 2A: Face)

```text
+--------------------------------------+
| <- Upload    Step 2 of 3: Analysis   |
+--------------------------------------+
|  [ Face Analysis ] | Hair Analysis   |
|  ----------------------------------  |
|  +--------------------------------+  |
|  |   [Uploaded Selfie + Subtle    |  |
|  |    Landmark Proportion Overlay]|  |
|  +--------------------------------+  |
|                                      |
|  Estimated Face Shape: OVAL          |
|  Confidence: [========--] 82%        |
|                                      |
|  Measured Proportions:               |
|  • Length / Width Ratio:  1.42       |
|  • Forehead / Jaw Ratio:  1.12       |
|  • Cheekbone / Jaw Ratio: 1.18       |
|                                      |
|  Not quite right? Adjust Face Shape: |
|  [ Oval v ]  (User Override)         |
|                                      |
|  [ Next: Confirm Hair Analysis -> ]  |
+--------------------------------------+
```
*Low-Confidence Banner (`< 60%`):* Amber alert — *"Confidence is moderate (54%) because hair or shadows obscure your forehead/jawline. Please confirm your face shape below or retake the photo."*

---

## Screen 7 — Hair & Beard Analysis (`/analyze/[id]` — Step 2B: Hair)

```text
+--------------------------------------+
| <- Face      Step 2 of 3: Analysis   |
+--------------------------------------+
|  Face Analysis | [ Hair Analysis ]   |
|  ----------------------------------  |
|  +--------------------------------+  |
|  |  [Photo with Optional Toggle:  |  |
|  |   Show Hair Segmentation Mask] |  |
|  +--------------------------------+  |
|                                      |
|  AI Estimates (Confirm or Edit):     |
|  • Hair Texture:  [ Wavy      v ] 86%|
|  • Hair Length:   [ Medium    v ] 90%|
|  • Hair Density:  [ Medium    v ] 74%|
|  • Beard Status:  [ Short Stubble v ]|
|                                      |
|  Styling Preferences:                |
|  • Maintenance:   (Low) (•Med) (High)|
|  • Vibe:          [ Modern Clean v ] |
|                                      |
|  [ Generate Recommendations -> ]     |
+--------------------------------------+
```

---

## Screen 8 — Recommendation Results & Barber Card (`/analyze/[id]/recommendations`)

```text
+--------------------------------------+
| <- Analysis     Your Recommendations |
+--------------------------------------+
|  Profile: Oval · Wavy · Med · Men's  |
|                                      |
|  Top Hairstyle Matches (4)           |
|  +--------------------------------+  |
|  | [Ref Img] #1 Textured Crop     |  |
|  | Match: 94% · Low Maintenance   |  |
|  | "Adds subtle top volume while  |  |
|  |  keeping sides tapered to      |  |
|  |  complement your oval ratios." |  |
|  | [Try On] [Barber Card] [Save]  |  |
|  +--------------------------------+  |
|                                      |
|  Coordinated Beard Matches (3)       |
|  +--------------------------------+  |
|  | [Ref Img] #1 Short Boxed Beard |  |
|  | Pairs well with: Textured Crop |  |
|  | [Try On] [Save]                |  |
|  +--------------------------------+  |
|                                      |
|  Was this analysis accurate?         |
|  [ Yes, Helpful ]  [ Needs Work ]    |
+--------------------------------------+
```

### Barber & Salon Reference Card View (Drawer / Dedicated `/barber-card/[analysisId]/[styleId]`)
```text
+--------------------------------------+
| <- Back       BARBER REFERENCE CARD  |
+--------------------------------------+
|  [ Style Preview / Try-On Image ]    |
|                                      |
|  Style: Textured Crop + Mid Fade     |
|  • Top:   2–2.5 in, point-cut texture|
|  • Sides: Mid skin fade (#0 to #2)   |
|  • Back:  Tapered natural neckline   |
|  • Beard: Short boxed (4mm), faded   |
|           into sideburns             |
|  • Daily: Matte clay on damp hair    |
|                                      |
|  [ Print / Save Card ] [ Close ]     |
+--------------------------------------+
```

---

## Screen 9 — Hairstyle Catalogue (`/catalogue/hairstyles`)

```text
+--------------------------------------+
| Hairstyle Catalogue       [Beards ->]|
+--------------------------------------+
| [ Search hairstyles...            ]  |
| [All] [Men's] [Women's]              |
| Face: [All v]  Texture: [All v]      |
|                                      |
|  +---------------+ +---------------+ |
|  | [Img]         | | [Img]         | |
|  | Textured Crop | | Layered Lob   | |
|  | Men · Low Mnt | | Women · Med   | |
|  | [View] [Save] | | [View] [Save] | |
|  +---------------+ +---------------+ |
|                                      |
|  [Dash] [Analyze] [Cat] [Saved] [His]|
+--------------------------------------+
```
*Desktop:* 3–4 column responsive card grid with sidebar filter panel.

---

## Screen 10 — Beard Catalogue (`/catalogue/beards`)

```text
+--------------------------------------+
| Beard Catalogue       [<- Hairstyles]|
+--------------------------------------+
| [ Search beard styles...          ]  |
| Length: [All] [Stubble] [Short] [Ful]|
| Face: [All v]  Maintenance: [All v]  |
|                                      |
|  +---------------+ +---------------+ |
|  | [Img]         | | [Img]         | |
|  | Short Boxed   | | Designer      | |
|  | Oval, Round   | | Stubble       | |
|  | [View] [Save] | | [View] [Save] | |
|  +---------------+ +---------------+ |
|                                      |
|  [Dash] [Analyze] [Cat] [Saved] [His]|
+--------------------------------------+
```

---

## Screen 11 — Virtual Try-On (`/tryon/[analysisId]`)

```text
+--------------------------------------+
| <- Results          Virtual Try-On   |
+--------------------------------------+
|  Quota: 1 / 5 AI Previews Today      |
|                                      |
|  Mode: [Colour] [Hairstyle] [Beard]  |
|                                      |
|  +--------------------------------+  |
|  |                                |  |
|  |      [ Live Preview Canvas /   |  |
|  |        Generated Image ]       |  |
|  |                                |  |
|  +--------------------------------+  |
|                                      |
|  (Colour Mode — Instant Free Mask):  |
|  (●) Natural  (●) Chestnut  (●) Ash  |
|  Intensity: [======----] 60%         |
|                                      |
|  (Hairstyle / Beard Mode):           |
|  Style: [ Textured Crop v ]          |
|  [ Generate AI Preview (5-12s) ]     |
|                                      |
|  *AI Simulation Preview — actual     |
|   salon results may vary.*           |
|  [ Compare Before/After ] [ Save ]   |
+--------------------------------------+
```

---

## Screen 12 — Before / After Comparison (Modal / Full-Width View)

```text
+--------------------------------------+
| <- Try-On      Before / After View   |
+--------------------------------------+
|  Drag slider to compare              |
|  +--------------------------------+  |
|  | BEFORE        ||        AFTER  |  |
|  |               ||               |  |
|  |   Original    <|>   AI Try-On  |  |
|  |    Photo      ||     Preview   |  |
|  |               ||               |  |
|  +--------------------------------+  |
|                                      |
|  Style: Textured Crop · Chestnut     |
|  [ ★ Favourite ]  [ Barber Card ]    |
|  [ Try Another Style ]               |
+--------------------------------------+
```

---

## Screen 13 — Saved Styles (`/saved`)

```text
+--------------------------------------+
| Saved Styles & Favourites            |
+--------------------------------------+
|  [Hairstyles (3)] [Beards (2)] [Try] |
|                                      |
|  +--------------------------------+  |
|  | [Img] Textured Crop (Men's)    |  |
|  | Saved 12 Dec · Low Maintenance |  |
|  | [Barber Card] [Remove]         |  |
|  +--------------------------------+  |
|  +--------------------------------+  |
|  | [Img] Layered Lob (Women's)    |  |
|  | Saved 10 Dec · Med Maintenance |  |
|  | [View Details] [Remove]        |  |
|  +--------------------------------+  |
|                                      |
|  [Dash] [Analyze] [Cat] [Saved] [His]|
+--------------------------------------+
```

---

## Screen 14 — User History (`/history`)

```text
+--------------------------------------+
| Analysis History                     |
+--------------------------------------+
| [ Search by shape or style...     ]  |
| Filter: [All v]  Sort: [Newest v]    |
|                                      |
|  +--------------------------------+  |
|  | [Thumb] 12 Dec 2026            |  |
|  | Oval (82%) · Wavy · Medium     |  |
|  | Top Pick: Textured Crop        |  |
|  | [View] [Try-Ons (2)] [Delete]  |  |
|  +--------------------------------+  |
|                                      |
|  < Prev    Page 1 of 2    Next >     |
|                                      |
|  [Dash] [Analyze] [Cat] [Saved] [His]|
+--------------------------------------+
```

---

## Screen 15 — Profile & Settings (`/settings`)

```text
+--------------------------------------+
| <- Dashboard    Profile & Settings   |
+--------------------------------------+
|  Account Details                     |
|  Name:  [ Hamza Ahmed             ]  |
|  Email: hamza@example.com (read-only)|
|                                      |
|  Default Grooming Preferences        |
|  Category:    [ Men's Hair & Beard v]|
|  Maintenance: [ Medium            v ]|
|  Style Vibe:  [ Modern Clean      v ]|
|  [ Save Changes ]                    |
|                                      |
|  Privacy & Data Controls             |
|  Photo Consent: Accepted (12 Dec)    |
|  [ View Privacy Policy ]             |
|  [ Delete All Uploaded Photos ]      |
|                                      |
|  Danger Zone                         |
|  [ Delete Account Permanently ]      |
|  [ Log Out ]                         |
+--------------------------------------+
```
