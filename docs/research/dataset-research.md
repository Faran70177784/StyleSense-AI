# Phase 1 — Dataset Research & Evaluation (Corrected Audit Edition)

> **Academic Integrity & Zero-Budget Notice:** No datasets have been downloaded. All findings below are verified against public repository metadata. **Datasets are strictly research/evaluation resources, not competitors.**

---

## 1. Evaluation of Project Owner's Initial Datasets

### Dataset 1 — Matting HairFaces
- **Supplied URL:** https://www.kaggle.com/datasets/tapakah68/matting-hairfaces
- **Classification:** **Not Recommended**
- **Verified Findings:**
  - Exact slug `tapakah68/matting-hairfaces` did **not** resolve publicly during verification (may be renamed, private, or removed; publisher `tapakah68` / Roman Kucev maintains related face-segmentation datasets on Kaggle).
  - **License & Commercial Risk:** Unverified; datasets by `tapakah68` are commonly under **non-commercial licenses** (e.g., `CC BY-NC-ND 4.0`).
  - **Suitability:** Not required for training because pretrained **MediaPipe Hair Segmenter** (`hair_segmenter.tflite`, Apache 2.0) already performs hair segmentation without training from scratch.

### Dataset 2 — Facial Hair Classification
- **Supplied URL:** https://huggingface.co/datasets/UniqueData/facial-hair-classification-dataset
- **Classification:** **Not Recommended**
- **Verified Findings:**
  - **Publisher:** UniqueData (`TrainingData.pro`).
  - **Image Count:** **Only 44 images (rows)** in the public Hugging Face preview repository.
  - **Labels:** Binary only (`beard` vs. `no_beard`) — does **not** label beard styles (stubble, boxed, goatee, balbo, full) or density/patchiness.
  - **License & Commercial Restrictions:** Preview evaluation only; full dataset and **commercial use require purchasing a paid license** from `trainingdata.pro`.
  - **Suitability:** **Do NOT use as a general training dataset.** Too small, too coarse, and commercially restricted.

### Dataset 3 — Face Shape Dataset
- **Supplied URL:** https://www.kaggle.com/datasets/niten19/face-shape-dataset
- **Classification:** **Not Recommended** *(for general training)* / **Conditional** *(partial female evaluation reference only)*
- **Verified Findings:**
  - **Publisher:** Niten Lama (`niten19`) on Kaggle.
  - **Image Count:** **5,000 images** (5 balanced classes: `Heart`, `Oblong`, `Oval`, `Round`, `Square`; 800 train + 200 test per class).
  - **Critical Limitations:** **100% female celebrities (0% male faces, virtually no bearded faces)**; missing `Diamond` class; studio lighting/makeup/pose bias.
  - **License:** **CC0: Public Domain** (permissive, though celebrity likeness rights remain a commercial consideration).
  - **Suitability:** **Do NOT use as a general training dataset.** Training on female-only faces produces severe gender bias. Acceptable *only* as a partial female reference benchmark.

---

## 2. Summary Table of Initial Datasets

| Dataset | Verified Size | Labels | License | Commercial Use | Classification |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **Matting HairFaces** | Unverified (slug not found) | Unverified | Unverified (likely Non-Commercial) | Restricted / Unverified | **Not Recommended** |
| **Facial Hair Classification** | **44 images** (preview only) | Binary: `beard`, `no_beard` | Preview / Paid Commercial | **No** (paid license) | **Not Recommended** |
| **Face Shape Dataset** | **5,000 images** (100% female) | 5 shapes (`Heart`, `Oblong`, `Oval`, `Round`, `Square`) | **CC0: Public Domain** | Permissive (note likeness rights) | **Not Recommended** *(training)* / **Conditional** *(female benchmark)* |

---

## 3. Exploratory University Evaluation Set vs. Commercial Generalization

### Proposed 20–50 Image Consent-Based Collection
- **Role:** **Exploratory university evaluation set** (satisfying University Guide Section 12.5's requirement for a 20–50 item evaluation set with documented failure analysis).
- **Composition:** Explicitly consented volunteer portraits and CC0/synthetic test portraits spanning men and women, multiple face shapes, hair textures, hair lengths, lighting conditions, and beard states.
- **Explicit Limitations (Must Be Documented Honestly):**
  1. **Insufficient for Broad Demographic Generalization:** A 20–50 image sample is statistically too small to prove generalization across global ethnicities, age groups, skin tones, coily/textured hair diversity, lighting environments, or camera optics.
  2. **High Confidence-Interval Variance:** Each single misclassification on 30 images shifts accuracy by ~3.3 percentage points.
  3. **Commercial Requirement:** Before any commercial deployment, StyleSense AI requires a **significantly larger, demographically balanced, consent-governed evaluation dataset (hundreds to thousands of diverse portraits)** audited for fairness across gender, age, hair texture, and skin tone.

---

## 4. Additional Academic Reference Datasets (Non-Commercial Literature Only)

| Dataset | Scope | License | Role |
| :--- | :--- | :--- | :--- |
| **CelebA** | 202,599 images, 40 attributes (`No_Beard`, `Goatee`, `Mustache`, `Wavy_Hair`, `Bangs`, etc.) | Non-commercial research only | Taxonomy & academic reference only |
| **CelebAMask-HQ / CelebAHairMask-HQ** | 30,000 high-res (1024×1024) 19-class facial/hair masks | Non-commercial research only | Academic segmentation reference only |
| **Figaro-1k** | ~1,050 hair images across 7 texture classes | Academic research | Hair-texture taxonomy reference only |
