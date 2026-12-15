# SafeCrop: recognising crop diseases from the noisy photos farmers really take

**CSE299 Junior Design, Fall 2026, Section 13, Group 7, North South University**
Supervisor: Md. Salman Shamil

| Member | Student ID | Main contributions |
| --- | --- | --- |
| Mohammad Nabil Ferdous | 2423275042 | Fine-tuning CLIP; ideas (photo quality check, random forests); raw site-visit photo collection |
| Radip Yasar Tahin | 2321717042 | Inference testing; web app front end and back end; ideas (Gemini 3.5 Flash-Lite, Gemini with reference photos) |
| Afra Ibnat | 2423047042 | Proposal and demo presentations; ideas (carrying image features between noise levels, retake loop pipeline) |

Farmers in Bangladesh check crop diseases with quick phone photos that are often blurry, dark, grainy or
compressed, while AI models are trained on clean photos and know least about local, little-studied diseases.
SafeCrop measures how much accuracy AI models lose as photos get noisier, whether **info-scarce** diseases
(little research or online data) suffer more than **info-rich** ones, and what brings the accuracy back.
It ends in a working web app that checks a leaf photo, warns about photo problems and gives advice.

This repository holds everything: the research code, the test data, every result, and the web app.

## Main results (accuracy at L3, the most severe noise level, 210 test images)

| Method | L3 accuracy | Info-rich vs info-scarce (L3) |
| --- | ---: | ---: |
| CLIP zero-shot (disease names only) | 3.8% | 3.5% vs 4.0% |
| Gemini 3.5 Flash-Lite (names only) | 12.9% | 29.4% vs 1.6% |
| CLIP photo database (5 most similar clean photos vote) | 40.0% | 48.2% vs 34.4% |
| Gemini + 5 reference photos + descriptions | 47.1% | 48.2% vs 46.4% |
| Noisy album (noisy copies in the database, Idea 1) | 95.2% | 95.3% vs 95.2% |
| SVM on CLIP features, trained with noisy copies (E2) | 97.6% | 97.6% vs 97.6% |
| **Fine-tuned CLIP + noisy copies (E4, used in the app)** | **97.1%** | **97.6% vs 96.8%** |
| E4 on *new* noise (same photos, noise made a different way) | 85.2% | 95.3% vs 78.4% |

All trained methods are scored with 5-fold cross-validation by photo (no photo is ever in both training and
test). In short: noise breaks off-the-shelf models, and Gemini fails almost completely on little-studied diseases;
showing the model labelled noisy examples brings L3 accuracy to about 97% and closes the info gap, but the gap
returns when the noise is made differently. Full tables: `docs/PROJECT_HISTORY.md`, `webapp/docs/results/` and `results/`.

## What is in this repository

```
SafeCrop/
├── src/safecrop/          research code: noise recipes, data loading, CLIP, scoring, fine-tuning
├── scripts/               one command per experiment (E0–E4, recipe B, comparisons, checks)
├── configs/               settings (default.yaml; every value can be changed with --set key=value)
├── data/                  the test set and its tables (see "Data" below)
│   ├── images/            840 test images: 210 photos x 4 noise levels (L0–L3), 224 x 224 PNG
│   ├── images_black_gram/ 120 images of the 8th disease (black gram yellow mosaic)
│   ├── extra_references/  240 PlantVillage photos (look-alike diseases and healthy leaves)
│   ├── baselines/         per-image answers of the earlier Colab experiments (Gemini, loop, fixes, ...)
│   ├── features/          saved frozen CLIP ViT-L/14 features
│   └── manifest*.csv      one row per image: disease, group, noise type, level, fold, source
├── results/               every run: settings, per-image predictions, neighbours, summary tables
├── notebooks/             Colab GPU runner + the earlier Colab notebooks (previous/)
├── docs/                  data card (DATA.md), project history, fine-tuning plan, original notes
├── webapp/                the SafeCrop web app
│   ├── backend/           FastAPI server: photo check, fine-tuned CLIP (E4), advice, tests
│   ├── frontend/          React 19 + Vite user interface
│   ├── docs/              model card, test results, project story, result tables
│   └── notebooks/         Colab notebook that builds the app's model files
├── requirements.txt       Python packages for the research code
└── THIRD_PARTY_NOTICES.md licences of the code, model and photos we use
```

## Data

- **Test set:** 210 public photos of 7 diseases (25–35 per disease), each saved clean (L0) and at three noise
  levels (L1 mild, L2 medium, L3 severe) with one of five noise types: sensor noise, hand-shake blur,
  out of focus, low light, JPEG compression. That gives 840 images. Black gram yellow mosaic adds 30 photos
  (120 images) as an extension. Raw photos from our site visit are in the project Drive (see Links); they are not
  part of the test set.
- **Disease groups** come from our Info-Richness Index (research papers, labelled public photos and Wikipedia
  words, rescaled over 20 candidate diseases):

  | | Western | Local (Bangladesh) |
  | --- | --- | --- |
  | **Info-rich** | potato late blight (0.98), apple scab (0.82) | rice stem borer (0.72), black gram yellow mosaic (0.65) |
  | **Info-scarce** | pear leaf spot (0.39), grape leaf blight (0.38) | jute mosaic (0.19), jute dieback (0.08) |

- **Changed data:** "recipe B" makes the same noise types a different way at the same strength (matched by
  MS-SSIM) to test robustness. Rebuild it with `python scripts/make_recipe_b.py` (not stored in git).
- **Labels and sources:** every disease label comes from the source dataset; noise type, level and fold come
  from our seeded generator. Photo sources and licences: PlantVillage (CC BY-SA 3.0), AppleLeaf9, DiaMOS Plant,
  Mendeley Data rice stem borer and IDBGL black gram (CC BY 4.0), Harvard Dataverse jute (CC0).
  See `docs/DATA.md` for the full data card and its known limits.

## Run the research code

Python 3.10–3.13. From the repository folder:

```bash
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt      # Intel Macs: requirements-intel-mac.txt
python scripts/check_setup.py        # checks data, noise recipe and scoring (should print only OK lines)
python scripts/check_setup.py --load-model   # downloads CLIP ViT-L/14 once (~1.7 GB)
python scripts/smoke_test.py         # runs every script once with a tiny model (~2 minutes)
```

| Experiment | Command | Where |
| --- | --- | --- |
| E0 frozen CLIP database + zero-shot | `python scripts/reproduce_baseline.py` | laptop |
| E1 noisy copies in the database | `python scripts/noisy_database.py` | laptop or Colab |
| E2 SVM on CLIP features | `python scripts/linear_probe.py --set linear_probe.classifier=svm --tag svm` | laptop |
| E3 fine-tuned CLIP | `python scripts/finetune.py --tag e3` | GPU (free Colab T4) |
| E4 fine-tuned CLIP + noisy copies | `python scripts/finetune.py --set finetune.db_noisy_copies=true --tag e4` | GPU |
| Add black gram (8 diseases) | add `--set black_gram=true` to any command | |
| New-noise test (recipe B) | `python scripts/make_recipe_b.py`, then add `--set test_set=recipe_b` | |
| Compare any runs | `python scripts/compare.py <predictions.csv> ...` / `python scripts/robustness.py ...` | laptop |

Each run writes a folder in `results/` with `summary.md`, per-image predictions and the settings used.
For a free GPU, `python scripts/pack_for_colab.py` makes a code zip for `notebooks/colab_gpu_runner.ipynb`.

## Run the web app

The app runs on a laptop: a FastAPI back end (port 8000) and a React front end (port 5173).

**1. Back end** (Python 3.11)

```bash
cd webapp/backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env                 # then add your free Gemini key from aistudio.google.com
uvicorn app.main:app --reload --port 8000    # API test page: http://localhost:8000/docs
```

The model files (about 240 MB) are not in git. Put them in `webapp/backend/models/`: copy the folder
`SafeCrop_app/app_model_files` from the project Google Drive, or rebuild them on Colab with
`webapp/notebooks/SafeCrop_app_model_export.ipynb`. The base CLIP model downloads by itself the first time.

**2. Front end** (Node.js 18 or newer)

```bash
cd webapp/frontend
npm install
cp .env.example .env.local           # VITE_API_URL=http://localhost:8000
npm run dev                          # opens http://localhost:5173
```

**3. Tests:** `cd webapp/backend && pytest` (the Gemini calls are faked in the tests).

What the app does: a photo check (16 measurements + two random forests) names the photo problem and its level;
fine-tuned CLIP (E4) compares the photo with 7,680 reference pictures and the 5 most similar vote; the answer
comes with a confidence word, the 5 similar pictures, a retake tip when the photo is too unclear, and advice
written by Gemini (or from our checked facts when Gemini is unavailable). Photos are never stored.
Pages: Home, Check a leaf, Result, Diseases, Model Analysis (accuracy charts), History, Profile.
Details and safety rules: `webapp/docs/MODEL_CARD.md`; feature tests: `webapp/docs/TEST_RESULTS.md`.

API: `GET /api/health`, `POST /api/check` (photo → answer), `POST /api/advice`, `GET /api/diseases`,
`GET /api/diseases/{id}`.

## Known limits

- All measured noise is computer-made, one problem per photo. Real farm photos were tested only once: the fine-tuned
  CLIP did well on our site-visit photos the night before the demo, but that test is not part of the measured results.
- Each disease comes from one photo source, so models can partly learn photo style (apple scab from another
  source: 100% → 7% on clean photos).
- With noise made a different way, the best model drops from about 97% to 85% at L3 and the info gap returns.
- Small data: 25–35 photos per disease and 210 images per level (about ±7 points of chance variation per level).
- CLIP always picks the closest picture in its library, so it cannot yet say "I don't know" for unknown photos.
- Only the default fine-tuning settings were tried.

## Links

Anyone with a link can open the Drive folders.

| What | Link |
| --- | --- |
| This repository (code, data, results, web app) | https://github.com/NabilRafi/SafeCrop |
| Dataset (clean, noisy and site-visit images) | https://drive.google.com/drive/folders/1q3rB5OeE9UBq9kQnvbbMCx996hbczyhh |
| Project folder (inference outputs and results) | https://drive.google.com/drive/folders/1qES4phoJ4_e1b_RV19XjrYfRMIhsnRf0 |
| Fine-tuning runs (code, test images, result zips) | https://drive.google.com/drive/folders/1EB43yD0e2c-kHmsbk46l89na6bvFMeMB |
| Colab notebooks | https://drive.google.com/drive/folders/1AaxAU0TmKNfnX91Npf2VMP0BXc1YowJ6 |
| Final presentation video | https://drive.google.com/drive/folders/1WxF20pysYm8TcMte_u1gjejvHGt5_CgO |

## Acknowledgements and licences

We thank our supervisor, Md. Salman Shamil, for his guidance. CLIP (OpenAI, MIT licence) weights come from
Hugging Face; four noise effects are adapted from `imagecorruptions` (Apache 2.0, Hendrycks & Dietterich, 2019);
photo licences are listed in `THIRD_PARTY_NOTICES.md` and `docs/DATA.md`. Gemini 3.5 Flash-Lite was used through
the free Google AI Studio API. Claude (Anthropic) helped us write code and documentation.

Never commit API keys: they belong in `.env` files, which git ignores.
