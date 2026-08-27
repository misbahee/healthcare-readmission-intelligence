"""
configs/constants.py

Single source of truth for the random seeds used across the project.

Three different seeds are in use. They are recorded here rather than unified,
because each one is baked into results that are already reported:

- Changing SPLIT_SEED redraws the patient-level train/test split, which
  invalidates every processed and feature CSV and every metric in the project.
- Changing MODEL_SEED or BOOSTING_SEED changes which configuration wins each
  grid search, so every reported test metric moves with it.

Unifying them is therefore not a cosmetic edit - it means re-running every grid
search in notebooks 05-09 and re-reconciling every reported figure. Until that is
worth doing, these are the values in force.
"""

from __future__ import annotations

# Patient-level train/test split - src/data/split.py, notebook 02.
# Determines which patients land in the test set. Everything downstream
# depends on this value.
SPLIT_SEED: int = 42

# Estimators in notebooks 05, 06 and 07:
# LogisticRegression, DecisionTreeClassifier, RandomForestClassifier,
# and the AdaBoost base estimator.
MODEL_SEED: int = 30

# Boosted estimators in notebooks 08 and 09:
# GradientBoostingClassifier and XGBClassifier.
BOOSTING_SEED: int = 32

# StratifiedGroupKFold used by every grid search in notebooks 06-09.
CV_SEED: int = 30


__all__ = ["SPLIT_SEED", "MODEL_SEED", "BOOSTING_SEED", "CV_SEED"]
