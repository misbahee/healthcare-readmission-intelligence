# Healthcare Readmission Intelligence

Predicting **30-day hospital readmission** for diabetic patients from the
*Diabetes 130-US Hospitals (1999–2008)* dataset.

**Live Portfolio Showcase:** [readmission.themisbah.xyz](https://readmission.themisbah.xyz)
(React + TypeScript + Vite + Tailwind CSS, deployed on Vercel with zero-backend
client-side Gradient Boosting inference).

The project runs end to end as a sequence of notebooks: dataset understanding →
cleaning → EDA → feature engineering → baselines → four tuned ensembles →
leaderboard → conclusion — and exports static model, evaluation, and notebook
artifacts to power the web showcase.

---

## The Problem

Hospitals want to know, at discharge, which patients are likely to come back within
30 days — early enough to schedule follow-up care, arrange medication review, or
allocate a discharge pharmacist.

**Task:** binary classification.

| `readmitted` | target |
| ------------ | ------ |
| `<30`        | 1      |
| `>30`        | 0      |
| `NO`         | 0      |

Only **actionable** encounters are modelled — length of stay 1–14 days, labs
performed, medications administered, and terminal discharges (death / hospice)
removed, since those patients cannot be readmitted and would otherwise inflate
class 0.

**Class balance:** ~11.3% positive. Heavily imbalanced.

---

## Results

Held-out test set: **20,124 encounters, 2,341 readmitted within 30 days (11.6%)**.
All models scored at the default 0.5 threshold.

| Model | ROC-AUC | F1 (class 1) | Recall (class 1) | Precision (class 1) |
| ----- | ------- | ------------ | ---------------- | ------------------- |
| Dummy (most frequent) | 0.5000 | 0.0000 | 0.0000 | 0.0000 |
| Decision Tree | 0.5239 | 0.1624 | 0.1713 | 0.1544 |
| Logistic Regression *(benchmark)* | 0.6508 | 0.2650 | 0.5468 | 0.1749 |
| AdaBoost (tuned) | 0.6432 | 0.2688 | 0.5758 | 0.1753 |
| XGBoost (tuned) | 0.6564 | 0.2698 | 0.5429 | 0.1795 |
| Gradient Boosting (tuned) | **0.6622** | 0.2721 | 0.5818 | 0.1776 |
| **Random Forest (tuned)** | 0.6610 | **0.2757** | **0.5844** | **0.1804** |

**Kept model: tuned Random Forest** — best F1 on the readmitted class, and it beats
the Logistic Regression benchmark on every metric. Gradient Boosting is the better
*ranker* (higher AUC) and is the model to prefer if the deployment is "rank patients
by risk and call the top N" rather than a fixed-threshold alert.

The four ensembles are separated by **0.007 F1**. Treat the ordering as a tie, not a
podium.

XGBoost is scored without early stopping — the grid's best configuration refit at a
fixed 200 rounds. In the original run early stopping never fired, so this is the same
model, minus the test-set `eval_set` that would otherwise have leaked.

> **Reproducibility note.** Every figure above is produced by
> `12_model_comparison.ipynb` on scikit-learn 1.9.0, and the notebooks agree with it.
> An earlier Colab run of the Random Forest reported ROC-AUC 0.6600, F1 0.2745, recall
> 0.5814, precision 0.1797 — same hyperparameters, same `random_state`, older
> scikit-learn. Random Forest's bootstrap RNG stream changed between versions, moving
> the result in the third decimal. Every other model reproduces exactly across versions,
> so pin scikit-learn if you need Random Forest figures to match to four places.

**Honest reading:** the model catches ~58% of true readmissions at ~0.18 precision —
roughly five to six flagged patients per real readmission. That is a usable screening
signal against an 11.6% base rate, and nowhere near a solved problem. The ceiling is
in the data: 30-day readmission is largely driven by what happens *after* discharge
(home support, follow-up attendance, medication affordability), none of which is in
claims data.

---

## What Drives the Prediction

Every single ensemble puts the same feature first:

1. `number_inpatient` — prior inpatient admissions
2. `total_prior_visits` — engineered: inpatient + emergency + outpatient
3. `discharge_disposition_id_Transferred_Facility`
4. `num_medications`, `number_diagnoses`, `num_lab_procedures` — case-complexity proxies
5. `time_in_hospital`, `age`

**Prior utilisation is the signal.** A patient who has been admitted before will be
admitted again — history beats diagnosis.

Notably, `A1C_clinical_response` — the hand-built clinical feature combining the A1C
test result with the doctor's medication-change decision — never reached any model's
top 20. 83% of encounters never measured A1C, so the feature is mostly one big
"Not_Measured" bucket. Domain intuition is a hypothesis, not a result.

---

## Repository Layout

```
healthcare-readmission-intelligence/
├── configs/
│   ├── paths.yaml              # all data paths (notebook-relative)
│   ├── features.py             # feature group definitions
│   ├── model.yaml              # (empty — reserved)
│   └── preprocessing.yaml      # (empty — reserved)
├── data/
│   ├── raw/                    # diabetic_data.csv, IDS_mapping.csv
│   ├── processed/              # train.csv, test.csv, train_groups.csv
│   └── features/               # train_features.csv, test_features.csv
├── models/                     # serialised tuned pipelines
├── notebooks/                  # 01 → 13, run in order
├── scripts/
│   ├── preprocessor.py         # get_preprocessor() — the shared ColumnTransformer
│   ├── evaluate.py             # evaluate_classifier() — fit + metrics in one call
│   ├── export_web_artifacts.py # exports gb_model.json, evaluation.json, notebooks.json + PNGs
│   ├── train.py                # (empty — reserved)
│   └── predict.py              # (empty — reserved)
├── src/data/
│   ├── cleaning.py             # placeholder→NaN, missing summary, binary target
│   ├── diagnosis.py            # ICD-9 → disease category
│   ├── specialty.py            # medical specialty → clinical group
│   └── split.py                # patient-level split + leakage check
├── web/                        # React + TypeScript + Vite portfolio & live screening demo
│   ├── public/data/            # exported static JSON artifacts and notebook charts
│   ├── src/                    # interactive demo, ROC/leaderboard, notebook explorer
│   └── vercel.json             # Vercel Vite build configuration
├── GLOSSARY.md                 # canonical domain terms (Patient, Encounter, Risk Score)
└── docs/adr/                   # architecture decision records
```

---

## Notebooks

| # | Notebook | What it does |
| - | -------- | ------------ |
| 01 | `01_dataset_understanding.ipynb` | Shape, dtypes, missingness, target definition, data-quality plan |
| 02 | `02_data_preprocessing.ipynb` | `?`→NaN, binary target, drop terminal discharges, group ICD-9 + specialty, **patient-level split**, save `processed/` |
| 03 | `03_exploratory_data_analysis.ipynb` | Distributions, target relationships, correlations, medication prevalence |
| 04 | `04_feature_engineering.ipynb` | Drop near-zero-variance meds, `total_prior_visits`, `high_utilizer`, ordinal `age`/`insulin`, `A1C_clinical_response`, ID consolidation, save `features/` |
| 05 | `05_baseline_models.ipynb` | Dummy / Logistic Regression / Decision Tree — the bar to beat |
| 06 | `06_random_forest.ipynb` | Two-phase grid search → tuned RF → saved |
| 07 | `07_adaboost.ipynb` | Coarse + fine grid search → tuned AdaBoost → saved |
| 08 | `08_gradient_boost.ipynb` | 432-config grid search with balanced sample weights → tuned GB |
| 09 | `09_xgboost.ipynb` | `scale_pos_weight`, grid search, early stopping → tuned XGBoost |
| 12 | `12_model_comparison.ipynb` | Loads every saved pipeline, one leaderboard on one test set |
| 13 | `13_final_conclusion.ipynb` | Findings, limitations, next steps |

Numbers 10 and 11 (LightGBM, CatBoost) were removed; the gap is intentional.

---

## Preventing Leakage

Three decisions carry the methodology:

**1. Patient-level split, not row-level.** The same `patient_nbr` appears in many
encounters. A random row split would put a patient's own history on both sides and
inflate every score. `src/data/split.py` splits on unique patients and
`leakage_check()` asserts zero overlap.

**2. Grouped cross-validation.** All grid searches use
`StratifiedGroupKFold(n_splits=5)` with `groups=patient_nbr`, so the same patient
never straddles a fold boundary either. Groups are loaded from
`data/processed/train_groups.csv`, saved at split time in row order.

**3. Every transform is fit on train only.** One-hot encoding and scaling live inside
the `Pipeline`, so `GridSearchCV` refits them per fold. The two transforms done
outside the pipeline — the `high_utilizer` 85th-percentile threshold and the `race`
mode imputation — are both computed on `X_train` and then applied to test.

---

## Handling Class Imbalance

Each algorithm gets its own equivalent of "balanced":

| Model | Mechanism |
| ----- | --------- |
| Logistic Regression, Decision Tree, Random Forest | `class_weight='balanced'` |
| AdaBoost | `class_weight='balanced'` on the base `DecisionTreeClassifier` |
| Gradient Boosting | `compute_sample_weight('balanced')` passed as `sample_weight` at fit |
| XGBoost | `scale_pos_weight = n_neg / n_pos` |

No resampling (SMOTE etc.) is used — weighting keeps the pipeline simple and avoids
synthesising clinical records.

---

## Random Seeds

Three seeds are in use, recorded in [`configs/constants.py`](configs/constants.py):

| Constant | Value | Where |
| -------- | ----: | ----- |
| `SPLIT_SEED` | 42 | Patient-level train/test split (`src/data/split.py`, notebook 02) |
| `MODEL_SEED` | 30 | Estimators in notebooks 05–07 |
| `BOOSTING_SEED` | 32 | Gradient Boosting and XGBoost in notebooks 08–09 |
| `CV_SEED` | 30 | `StratifiedGroupKFold` in every grid search |

They are documented rather than unified on purpose. Each is baked into results that are
already reported: changing `SPLIT_SEED` redraws the split and invalidates every CSV and
metric in the project, while changing a model seed changes which configuration wins its
grid search. Unifying them means re-running every grid search in notebooks 05–09 —
notebook 08's alone is 2,160 fits — and re-reconciling every reported figure.

The notebooks still write these values as literals. `src/data/split.py` imports
`SPLIT_SEED` directly; the notebook literals are best swapped for imports the next time
a notebook is re-executed anyway, so that source and saved outputs stay in step.

---

## Setup

Requires **Python 3.11**. The project is managed entirely with
[uv](https://docs.astral.sh/uv/) — `pyproject.toml` and `uv.lock` are the single
source of truth for dependencies. There is no `requirements.txt`.

```bash
uv sync
```

That installs everything the notebooks and `src/` need, pinned to the lockfile.
Point your editor at `.venv` and run the notebooks through its Jupyter integration
(`ipykernel` is included).

To use JupyterLab instead, pull in the optional `notebook` group:

```bash
uv sync --group notebook
uv run jupyter lab
```

Add a dependency with `uv add <package>` — never `pip install`, which writes into
`.venv` without updating the lockfile.

**Environment note.** The saved pipelines in `models/` are pickles and are tied to the
scikit-learn version that wrote them; they were rebuilt on **scikit-learn 1.9.0**, the
version `uv.lock` pins. An older set, written in Colab, could not be unpickled after an
upgrade (`_RemainderColsList` was removed from `sklearn.compose._column_transformer`).
If loading a model ever raises `AttributeError` from inside sklearn's internals, that is
what happened — retrain rather than trying to downgrade.

Notebook 09 requests `device="cuda"`. On a machine with no GPU, XGBoost warns and falls
back to CPU, so it runs either way.

---

## Running the Pipeline

Run the notebooks in order from inside `notebooks/` — every path in
`configs/paths.yaml` is relative to that directory.

```
01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 12 → 13
```

Notebooks 02 and 04 write the CSVs that everything downstream reads, so they must run
before 05–09. Notebook 12 loads the saved pipelines from `models/` and will report
`missing` for any model whose save cell has not been run.

---

## Data

**Source:** [UCI Machine Learning Repository — Diabetes 130-US hospitals for years 1999-2008](https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008)

| Stage | Rows | Columns |
| ----- | ---- | ------- |
| Raw | 101,766 | 50 |
| After cleaning + actionable filter | 99,343 | 46 |
| Train features | 79,219 (55,992 patients) | 37 + target |
| Test features | 20,124 | 37 + target |

---

## Known Limitations

- **Fixed 0.5 threshold.** Every score in the table is a decision at 0.5. Precision
  and recall should be traded deliberately against the cost of a false alert; the
  model ordering may change once the threshold is tuned.
- **1999–2008 US data.** Care pathways, coding practice and readmission policy have
  all moved since.
- **No calibration or fairness audit.** Predicted probabilities have not been checked
  against observed rates, and recall has not been broken out by race, age or payer.
- **Post-discharge factors are absent** from claims data entirely, and they are most
  of what actually determines readmission.

---

## Next Steps

1. Tune the decision threshold against a real cost model instead of using 0.5.
2. Add discharge-side features: follow-up appointment scheduled, days since last
   admission, discharge medication count.
3. Reframe as ranking under fixed capacity — "who should the discharge pharmacist
   call today?" — which suits AUC far better than fixed-threshold F1.
4. Check calibration and subgroup fairness before anything approaches a clinic.
