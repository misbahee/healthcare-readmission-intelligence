"""
scripts/export_web_artifacts.py

Exports static JSON artifacts and notebook chart PNGs into web/public/data/
for zero-backend client-side inference and interactive portfolio presentation.
"""

from __future__ import annotations

import base64
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import roc_curve

ROOT = Path(__file__).resolve().parent.parent
WEB_DATA_DIR = ROOT / "web" / "public" / "data"
CHARTS_DIR = WEB_DATA_DIR / "charts"


def export_gb_model(df_train: pd.DataFrame, df_test: pd.DataFrame) -> dict:
    """Export tuned_gb_pipeline.joblib and preprocessor parameters to compact JSON."""
    pipe = joblib.load(ROOT / "models" / "tuned_gb_pipeline.joblib")
    pre = pipe.named_steps["preprocessor"]
    clf = pipe.named_steps["gradientboost"]

    ohe = pre.named_transformers_["one_hot_encoder"]
    scaler = pre.named_transformers_["scaler"]

    ohe_cols = list(pre.transformers_[0][2])
    scaler_cols = list(pre.transformers_[1][2])
    remainder_cols = list(pre.transformers_[2][2])

    one_hot_spec = []
    for col, cats, drop_idx in zip(ohe_cols, ohe.categories_, ohe.drop_idx_):
        cats_list = [str(c) for c in cats]
        kept_cats = [c for i, c in enumerate(cats_list) if i != drop_idx]
        one_hot_spec.append(
            {
                "column": col,
                "all_categories": cats_list,
                "kept_categories": kept_cats,
            }
        )

    scaler_spec = {
        "columns": scaler_cols,
        "mean": [round(float(m), 6) for m in scaler.mean_],
        "scale": [round(float(s), 6) for s in scaler.scale_],
    }

    n_features = len(pre.get_feature_names_out())
    init_score = float(clf._raw_predict_init(np.zeros((1, n_features)))[0, 0])

    trees = []
    for est in clf.estimators_[:, 0]:
        t = est.tree_
        trees.append(
            {
                "left": [int(x) for x in t.children_left],
                "right": [int(x) for x in t.children_right],
                "feature": [int(x) for x in t.feature],
                "threshold": [round(float(x), 6) for x in t.threshold],
                "value": [round(float(x[0, 0]), 6) for x in t.value],
            }
        )

    # Build curated presets from test_features.csv
    X_test = df_test.drop(columns=["readmitted_binary"])
    probs_gb = pipe.predict_proba(X_test)[:, 1]

    # Pick 4 representative encounters from test set
    low_idx = int(np.argmin(np.abs(probs_gb - 0.18)))
    mod_idx = int(np.argmin(np.abs(probs_gb - 0.44)))
    high_idx = int(
        np.where(
            (X_test["number_inpatient"] >= 3) & (probs_gb >= 0.72)
        )[0][0]
    )
    transfer_mask = (
        X_test["discharge_disposition_id"] == "Transferred_Facility"
    ) & (probs_gb >= 0.58)
    transfer_idx = int(np.where(transfer_mask)[0][0])

    preset_defs = [
        (
            "low-risk",
            "Low-Risk First Admission",
            "No prior inpatient visits, discharged home, short stay.",
            low_idx,
        ),
        (
            "moderate-risk",
            "Borderline Polypharmacy",
            "Multiple diagnoses and medications; near the 0.50 decision boundary.",
            mod_idx,
        ),
        (
            "transferred-facility",
            "Transferred to Facility",
            "Discharged to skilled nursing / rehab facility with elevated risk.",
            transfer_idx,
        ),
        (
            "high-utilizer",
            "High-Utilizer Inpatient",
            "Multiple prior inpatient admissions — strongest readmission signal.",
            high_idx,
        ),
    ]

    presets = []
    for pid, label, desc, idx in preset_defs:
        row = X_test.iloc[idx].to_dict()
        clean_row = {
            k: (int(v) if isinstance(v, (np.integer, int)) else str(v))
            for k, v in row.items()
        }
        presets.append(
            {
                "id": pid,
                "label": label,
                "description": desc,
                "expected_gb_prob": round(float(probs_gb[idx]), 6),
                "features": clean_row,
            }
        )

    model_payload = {
        "model_name": "Gradient Boosting (Tuned)",
        "init_score": round(init_score, 6),
        "learning_rate": float(clf.learning_rate),
        "high_utilizer_threshold": 3,
        "one_hot": one_hot_spec,
        "scaler": scaler_spec,
        "remainder": remainder_cols,
        "n_features": n_features,
        "trees": trees,
        "presets": presets,
    }

    with open(WEB_DATA_DIR / "gb_model.json", "w") as f:
        json.dump(model_payload, f, separators=(",", ":"))

    return {"pipe_gb": pipe, "probs_gb": probs_gb}


def export_evaluation(
    df_test: pd.DataFrame, probs_gb: np.ndarray, pipe_gb: object
) -> None:
    """Export leaderboard, ROC curves, feature importances, and threshold bins."""
    X_test = df_test.drop(columns=["readmitted_binary"])
    y_test = df_test["readmitted_binary"].to_numpy()

    # Load other saved models for ROC curves
    models_to_curve = {
        "Gradient Boosting (tuned)": probs_gb,
    }
    for label, fname in [
        ("Random Forest (tuned)", "tuned_rf_pipeline.joblib"),
        ("XGBoost (tuned)", "tuned_xgb_pipeline.joblib"),
        ("AdaBoost (tuned)", "adaboost_model.pkl"),
    ]:
        m = joblib.load(ROOT / "models" / fname)
        models_to_curve[label] = m.predict_proba(X_test)[:, 1]

    roc_curves = {}
    for label, probs in models_to_curve.items():
        fpr, tpr, _ = roc_curve(y_test, probs)
        # Downsample to 65 points for compact SVG rendering
        idx = np.linspace(0, len(fpr) - 1, 65, dtype=int)
        roc_curves[label] = [
            {"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)}
            for i in idx
        ]

    # Leaderboard from README / 12_model_comparison.ipynb (threshold 0.50)
    leaderboard = [
        {
            "model": "Random Forest (tuned)",
            "roc_auc": 0.6610,
            "f1": 0.2757,
            "recall": 0.5844,
            "precision": 0.1804,
            "badge": "Best F1 (Kept)",
        },
        {
            "model": "Gradient Boosting (tuned)",
            "roc_auc": 0.6622,
            "f1": 0.2721,
            "recall": 0.5818,
            "precision": 0.1776,
            "badge": "Best AUC (Demo)",
        },
        {
            "model": "XGBoost (tuned)",
            "roc_auc": 0.6564,
            "f1": 0.2698,
            "recall": 0.5429,
            "precision": 0.1795,
            "badge": None,
        },
        {
            "model": "AdaBoost (tuned)",
            "roc_auc": 0.6432,
            "f1": 0.2688,
            "recall": 0.5758,
            "precision": 0.1753,
            "badge": None,
        },
        {
            "model": "Logistic Regression",
            "roc_auc": 0.6508,
            "f1": 0.2650,
            "recall": 0.5468,
            "precision": 0.1749,
            "badge": "Benchmark",
        },
        {
            "model": "Decision Tree",
            "roc_auc": 0.5239,
            "f1": 0.1624,
            "recall": 0.1713,
            "precision": 0.1544,
            "badge": None,
        },
        {
            "model": "Dummy (most frequent)",
            "roc_auc": 0.5000,
            "f1": 0.0000,
            "recall": 0.0000,
            "precision": 0.0000,
            "badge": "Baseline",
        },
    ]

    # Feature importances from Gradient Boosting
    pre = pipe_gb.named_steps["preprocessor"]
    clf = pipe_gb.named_steps["gradientboost"]
    raw_names = pre.get_feature_names_out()
    importances = clf.feature_importances_

    clean_names = [
        n.replace("one_hot_encoder__", "")
        .replace("scaler__", "")
        .replace("remainder__", "")
        for n in raw_names
    ]
    fi_pairs = sorted(
        zip(clean_names, importances), key=lambda x: x[1], reverse=True
    )
    top_features = [
        {"feature": name, "importance": round(float(imp), 4)}
        for name, imp in fi_pairs[:15]
    ]

    # A1C_clinical_response combined rank / total importance
    a1c_imp = sum(imp for name, imp in fi_pairs if "A1C_clinical_response" in name)

    # 100 probability bins [0.00, 0.01), ..., [0.99, 1.00] for live threshold matrix
    bins = []
    for b in range(100):
        lo = b / 100.0
        hi = (b + 1) / 100.0
        if b == 99:
            mask = (probs_gb >= lo) & (probs_gb <= 1.0)
        else:
            mask = (probs_gb >= lo) & (probs_gb < hi)
        pos = int(np.sum(y_test[mask] == 1))
        neg = int(np.sum(y_test[mask] == 0))
        bins.append({"min": round(lo, 2), "pos": pos, "neg": neg})

    eval_payload = {
        "test_encounters": int(len(y_test)),
        "test_positives": int(np.sum(y_test == 1)),
        "test_base_rate": round(float(np.mean(y_test)), 4),
        "leaderboard": leaderboard,
        "roc_curves": roc_curves,
        "top_features": top_features,
        "a1c_combined_importance": round(float(a1c_imp), 4),
        "threshold_bins": bins,
    }

    with open(WEB_DATA_DIR / "evaluation.json", "w") as f:
        json.dump(eval_payload, f, indent=2)


def export_notebooks() -> None:
    """Extract all 11 notebooks into structured JSON + PNG charts."""
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)
    nb_files = sorted((ROOT / "notebooks").glob("*.ipynb"))
    notebooks_out = []

    for nb_path in nb_files:
        with open(nb_path, "r", encoding="utf-8") as f:
            nb = json.load(f)

        slug = nb_path.stem
        parts = slug.split("_", 1)
        number = parts[0]
        title = parts[1].replace("_", " ").title() if len(parts) > 1 else slug

        cells_out = []
        chart_idx = 0
        for cell in nb.get("cells", []):
            ctype = cell.get("cell_type")
            source = "".join(cell.get("source", []))
            if not source.strip() and not cell.get("outputs"):
                continue

            if ctype == "markdown":
                cells_out.append({"type": "markdown", "content": source})
            elif ctype == "code":
                text_outputs = []
                images = []
                for out in cell.get("outputs", []):
                    otype = out.get("output_type")
                    if otype == "stream":
                        txt = "".join(out.get("text", []))
                        if txt.strip():
                            text_outputs.append(txt[:2500])
                    elif otype in ("execute_result", "display_data"):
                        data = out.get("data", {})
                        if "image/png" in data:
                            img_b64 = data["image/png"]
                            if isinstance(img_b64, list):
                                img_b64 = "".join(img_b64)
                            img_name = f"{slug}_{chart_idx}.png"
                            chart_idx += 1
                            with open(CHARTS_DIR / img_name, "wb") as img_f:
                                img_f.write(base64.b64decode(img_b64))
                            images.append(f"/data/charts/{img_name}")
                        elif "text/plain" in data:
                            txt = "".join(data["text/plain"])
                            if txt.strip() and not txt.startswith("<Figure"):
                                text_outputs.append(txt[:1500])

                cells_out.append(
                    {
                        "type": "code",
                        "content": source,
                        "text_output": "\n".join(text_outputs).strip() or None,
                        "images": images,
                    }
                )

        notebooks_out.append(
            {
                "id": slug,
                "number": number,
                "title": title,
                "filename": nb_path.name,
                "cell_count": len(cells_out),
                "chart_count": chart_idx,
                "cells": cells_out,
            }
        )

    with open(WEB_DATA_DIR / "notebooks.json", "w", encoding="utf-8") as f:
        json.dump({"notebooks": notebooks_out}, f)


def main() -> None:
    WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)
    df_train = pd.read_csv(ROOT / "data" / "features" / "train_features.csv")
    df_test = pd.read_csv(ROOT / "data" / "features" / "test_features.csv")

    res = export_gb_model(df_train, df_test)
    export_evaluation(df_test, res["probs_gb"], res["pipe_gb"])
    export_notebooks()

    print("Exported artifacts to", WEB_DATA_DIR)
    for p in sorted(WEB_DATA_DIR.glob("*.json")):
        print(f"  {p.name}: {p.stat().st_size / 1024:.1f} KB")
    charts = list(CHARTS_DIR.glob("*.png"))
    print(f"  charts/: {len(charts)} PNG files")


if __name__ == "__main__":
    main()
