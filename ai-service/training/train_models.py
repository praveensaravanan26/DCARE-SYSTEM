"""
DCARE - ML Model Training & Benchmark Pipeline
Trains & Evaluates:
1. Logistic Regression (Scaled Linear Baseline)
2. Support Vector Machine - RBF (Scaled Non-Linear Baseline)
3. Random Forest Classifier (Supervised Bagging Ensemble)
4. XGBoost Classifier (Primary Supervised Gradient Boosted Trees)
5. Isolation Forest (Unsupervised Multivariate Anomaly Detector)

Generates a realistic controlled synthetic benchmark dataset with overlapping
class distributions and borderline cases, computes 5-fold Stratified CV and
held-out test metrics, and persists models + verified metrics to models/.
"""

import os
import json
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_validate
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)
import xgboost as xgb
import joblib

RANDOM_STATE = 42
ZSCORE_DENOMINATOR = 15000.0

FEATURE_COLUMNS = [
    'claim_amount',
    'historical_avg_amount',
    'amount_deviation',
    'claim_amount_zscore',
    'claim_frequency_90d',
    'days_since_last_claim',
    'previous_claim_count',
    'garage_repeat_count',
    'document_mismatch_count',
    'duplicate_indicator',
    'invoice_reuse_indicator',
    'policy_age_days',
    'incident_to_claim_delay_days',
]


def generate_controlled_synthetic_dataset(n_samples: int = 6000, seed: int = RANDOM_STATE) -> pd.DataFrame:
    """
    Generates a realistic, controlled synthetic motor insurance claims dataset
    with genuine feature overlap, legitimate high-severity edge cases, and subtle
    fraudulent patterns (no trivial single-feature linear separation).
    """
    rng = np.random.default_rng(seed)
    print(f"[*] Generating {n_samples} realistic synthetic claim records...")

    n_normal = int(n_samples * 0.80)
    n_suspicious = n_samples - n_normal

    # --- Normal / Legitimate Claims (includes ~12% legitimate severe accidents & occasional typos) ---
    normal_amounts = rng.gamma(shape=3.2, scale=9500, size=n_normal) + 2500
    # Some legitimate major collisions have high amounts
    severe_mask = rng.random(n_normal) < 0.12
    normal_amounts[severe_mask] += rng.uniform(35000, 95000, size=severe_mask.sum())

    normal_hist_avg = np.clip(
        normal_amounts * rng.uniform(0.55, 1.35, size=n_normal) + rng.normal(0, 6000, size=n_normal),
        4000,
        None,
    )
    # Severe one-off accidents deviate from the policyholder's historical average
    normal_hist_avg[severe_mask] = rng.gamma(shape=3.0, scale=7500, size=severe_mask.sum()) + 5000
    normal_dev = normal_amounts - normal_hist_avg
    normal_zscore = normal_dev / ZSCORE_DENOMINATOR

    normal_freq_90d = rng.choice([0, 1, 2, 3], size=n_normal, p=[0.68, 0.23, 0.07, 0.02])
    normal_days_last = rng.integers(15, 750, size=n_normal)
    # If freq_90d == 0, bias days_since_last_claim higher, but keep overlap with suspicious
    zero_freq = normal_freq_90d == 0
    normal_days_last[zero_freq] = rng.integers(60, 800, size=zero_freq.sum())

    normal_prev_count = rng.poisson(lam=1.2, size=n_normal)
    normal_garage_rep = rng.choice([0, 1, 2], size=n_normal, p=[0.74, 0.20, 0.06])
    normal_mismatches = rng.choice([0, 1, 2], size=n_normal, p=[0.78, 0.18, 0.04])
    normal_duplicates = rng.choice([0, 1], size=n_normal, p=[0.985, 0.015])
    normal_invoice_reuse = rng.choice([0, 1], size=n_normal, p=[0.99, 0.01])
    normal_policy_age = rng.integers(30, 2400, size=n_normal)
    normal_delay_days = np.clip(rng.exponential(scale=7.0, size=n_normal).astype(int) + 1, 1, 45)
    normal_target = np.zeros(n_normal, dtype=int)

    df_normal = pd.DataFrame({
        'claim_amount': np.round(normal_amounts, 2),
        'historical_avg_amount': np.round(normal_hist_avg, 2),
        'amount_deviation': np.round(normal_dev, 2),
        'claim_amount_zscore': np.round(normal_zscore, 4),
        'claim_frequency_90d': normal_freq_90d,
        'days_since_last_claim': normal_days_last,
        'previous_claim_count': normal_prev_count,
        'garage_repeat_count': normal_garage_rep,
        'document_mismatch_count': normal_mismatches,
        'duplicate_indicator': normal_duplicates,
        'invoice_reuse_indicator': normal_invoice_reuse,
        'policy_age_days': normal_policy_age,
        'incident_to_claim_delay_days': normal_delay_days,
        'is_suspicious': normal_target,
    })

    # --- Suspicious / Fraudulent Claims (mix of clear fraud + subtle opportunistic fraud) ---
    susp_amounts = rng.gamma(shape=4.5, scale=14500, size=n_suspicious) + 10000
    subtle_mask = rng.random(n_suspicious) < 0.25
    susp_amounts[subtle_mask] = rng.gamma(shape=3.5, scale=9000, size=subtle_mask.sum()) + 6000

    susp_hist_avg = np.clip(
        rng.gamma(shape=3.2, scale=7500, size=n_suspicious) + 5000,
        4000,
        None,
    )
    susp_dev = susp_amounts - susp_hist_avg
    susp_zscore = susp_dev / ZSCORE_DENOMINATOR

    susp_freq_90d = rng.choice([0, 1, 2, 3, 4], size=n_suspicious, p=[0.18, 0.24, 0.30, 0.18, 0.10])
    susp_days_last = rng.integers(5, 240, size=n_suspicious)
    susp_prev_count = rng.poisson(lam=2.6, size=n_suspicious)
    susp_garage_rep = rng.choice([0, 1, 2, 3], size=n_suspicious, p=[0.32, 0.32, 0.24, 0.12])
    susp_mismatches = rng.choice([0, 1, 2, 3, 4], size=n_suspicious, p=[0.22, 0.30, 0.28, 0.14, 0.06])
    susp_duplicates = rng.choice([0, 1], size=n_suspicious, p=[0.74, 0.26])
    susp_invoice_reuse = rng.choice([0, 1], size=n_suspicious, p=[0.70, 0.30])
    susp_policy_age = rng.integers(10, 900, size=n_suspicious)
    susp_delay_days = np.clip(rng.integers(2, 60, size=n_suspicious), 1, 60)
    susp_target = np.ones(n_suspicious, dtype=int)

    df_suspicious = pd.DataFrame({
        'claim_amount': np.round(susp_amounts, 2),
        'historical_avg_amount': np.round(susp_hist_avg, 2),
        'amount_deviation': np.round(susp_dev, 2),
        'claim_amount_zscore': np.round(susp_zscore, 4),
        'claim_frequency_90d': susp_freq_90d,
        'days_since_last_claim': susp_days_last,
        'previous_claim_count': susp_prev_count,
        'garage_repeat_count': susp_garage_rep,
        'document_mismatch_count': susp_mismatches,
        'duplicate_indicator': susp_duplicates,
        'invoice_reuse_indicator': susp_invoice_reuse,
        'policy_age_days': susp_policy_age,
        'incident_to_claim_delay_days': susp_delay_days,
        'is_suspicious': susp_target,
    })

    df = pd.concat([df_normal, df_suspicious], ignore_index=True)

    # Introduce 2.5% real-world adjudication ambiguity / label noise
    flip_mask = rng.random(len(df)) < 0.025
    df.loc[flip_mask, 'is_suspicious'] = 1 - df.loc[flip_mask, 'is_suspicious']

    df = df.sample(frac=1.0, random_state=seed).reset_index(drop=True)
    return df


def _evaluate_binary_classifier(name, model, X_train, y_train, X_test, y_test, cv):
    cv_res = cross_validate(
        model,
        X_train,
        y_train,
        cv=cv,
        scoring=['accuracy', 'f1', 'roc_auc'],
        n_jobs=-1,
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    if hasattr(model, 'predict_proba'):
        probs = model.predict_proba(X_test)[:, 1]
    else:
        scores = model.decision_function(X_test)
        probs = 1.0 / (1.0 + np.exp(-scores))

    metrics = {
        'accuracy': round(float(accuracy_score(y_test, preds)), 4),
        'precision': round(float(precision_score(y_test, preds)), 4),
        'recall': round(float(recall_score(y_test, preds)), 4),
        'f1': round(float(f1_score(y_test, preds)), 4),
        'roc_auc': round(float(roc_auc_score(y_test, probs)), 4),
        'cv_accuracy_mean': round(float(np.mean(cv_res['test_accuracy'])), 4),
        'cv_f1_mean': round(float(np.mean(cv_res['test_f1'])), 4),
        'cv_roc_auc_mean': round(float(np.mean(cv_res['test_roc_auc'])), 4),
        'confusion_matrix': confusion_matrix(y_test, preds).tolist(),
    }
    print(
        f"  [{name}] Acc={metrics['accuracy']:.4f} | Prec={metrics['precision']:.4f} "
        f"| Rec={metrics['recall']:.4f} | F1={metrics['f1']:.4f} | AUC={metrics['roc_auc']:.4f} "
        f"| 5-Fold CV AUC={metrics['cv_roc_auc_mean']:.4f}"
    )
    return model, metrics


def train_and_evaluate():
    project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    models_dir = os.environ.get("DCARE_MODELS_DIR", os.path.join(project_root, "models"))
    datasets_dir = os.environ.get("DCARE_DATASETS_DIR", os.path.join(project_root, "datasets"))
    os.makedirs(models_dir, exist_ok=True)
    os.makedirs(datasets_dir, exist_ok=True)

    df = generate_controlled_synthetic_dataset(n_samples=6000, seed=RANDOM_STATE)
    dataset_path = os.path.join(datasets_dir, "controlled_synthetic_insurance_claims.csv")
    df.to_csv(dataset_path, index=False)
    print(f"[+] Saved controlled synthetic dataset to {dataset_path}")

    X = df[FEATURE_COLUMNS]
    y = df['is_suspicious']

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=RANDOM_STATE, stratify=y
    )

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    joblib.dump(scaler, os.path.join(models_dir, "feature_scaler.joblib"))

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    print("[*] Training & benchmarking supervised models (5-Fold Stratified CV + 20% holdout)...")

    # Baseline 1: Logistic Regression
    lr_model = LogisticRegression(
        max_iter=1000,
        class_weight='balanced',
        C=0.5,
        random_state=RANDOM_STATE,
    )
    _, lr_metrics = _evaluate_binary_classifier(
        "Logistic Regression", lr_model, X_train_scaled, y_train, X_test_scaled, y_test, cv
    )

    # Baseline 2: SVM (RBF)
    svm_model = SVC(
        kernel='rbf',
        C=1.0,
        class_weight='balanced',
        probability=True,
        random_state=RANDOM_STATE,
    )
    _, svm_metrics = _evaluate_binary_classifier(
        "SVM (RBF)", svm_model, X_train_scaled, y_train, X_test_scaled, y_test, cv
    )

    # Model 3: Random Forest
    rf_model = RandomForestClassifier(
        n_estimators=160,
        max_depth=10,
        min_samples_leaf=3,
        class_weight='balanced',
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )
    rf_model, rf_metrics = _evaluate_binary_classifier(
        "Random Forest", rf_model, X_train, y_train, X_test, y_test, cv
    )
    joblib.dump(rf_model, os.path.join(models_dir, "random_forest_model.joblib"))

    # Model 4: XGBoost (Primary)
    pos_weight = float((len(y_train) - int(y_train.sum())) / max(1, int(y_train.sum())))
    xgb_model = xgb.XGBClassifier(
        n_estimators=180,
        max_depth=5,
        learning_rate=0.06,
        subsample=0.85,
        colsample_bytree=0.85,
        min_child_weight=3,
        reg_lambda=1.5,
        scale_pos_weight=pos_weight,
        eval_metric='logloss',
        random_state=RANDOM_STATE,
    )
    xgb_model, xgb_metrics = _evaluate_binary_classifier(
        "XGBoost", xgb_model, X_train, y_train, X_test, y_test, cv
    )
    xgb_model.save_model(os.path.join(models_dir, "xgboost_fraud_model.json"))
    joblib.dump(xgb_model, os.path.join(models_dir, "xgboost_fraud_model.joblib"))

    # Model 5: Isolation Forest (Unsupervised)
    print("[*] Training Isolation Forest (Unsupervised Anomaly Detector)...")
    contamination = round(float(y_train.mean()), 4)
    iso_model = IsolationForest(
        n_estimators=150,
        contamination=contamination,
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )
    iso_model.fit(X_train_scaled)
    joblib.dump(iso_model, os.path.join(models_dir, "isolation_forest_model.joblib"))

    iso_anomaly_scores = -iso_model.decision_function(X_test_scaled)
    iso_preds = (iso_model.predict(X_test_scaled) == -1).astype(int)
    iso_metrics = {
        'contamination': contamination,
        'accuracy': round(float(accuracy_score(y_test, iso_preds)), 4),
        'precision': round(float(precision_score(y_test, iso_preds)), 4),
        'recall': round(float(recall_score(y_test, iso_preds)), 4),
        'f1': round(float(f1_score(y_test, iso_preds)), 4),
        'roc_auc': round(float(roc_auc_score(y_test, iso_anomaly_scores)), 4),
        'mean_anomaly_score_test': round(float(np.mean(iso_anomaly_scores)), 4),
        'confusion_matrix': confusion_matrix(y_test, iso_preds).tolist(),
    }
    print(
        f"  [Isolation Forest] Acc={iso_metrics['accuracy']:.4f} | "
        f"F1={iso_metrics['f1']:.4f} | ROC-AUC={iso_metrics['roc_auc']:.4f}"
    )

    all_metrics = {
        'dataset_summary': {
            'total_samples': int(len(df)),
            'features_count': int(len(FEATURE_COLUMNS)),
            'training_samples': int(len(X_train)),
            'test_samples': int(len(X_test)),
            'suspicious_ratio': round(float(y.mean()), 4),
            'cv_folds': 5,
            'zscore_denominator': ZSCORE_DENOMINATOR,
            'dataset_note': (
                'Controlled synthetic motor insurance benchmark with overlapping class '
                'distributions, severe legitimate claim edge cases, and 2.5% label noise.'
            ),
        },
        'logistic_regression': lr_metrics,
        'svm_rbf': svm_metrics,
        'random_forest': rf_metrics,
        'xgboost': xgb_metrics,
        'isolation_forest': iso_metrics,
    }

    metrics_path = os.path.join(models_dir, "model_metrics.json")
    with open(metrics_path, 'w') as f:
        json.dump(all_metrics, f, indent=2)

    config_path = os.path.join(models_dir, "feature_config.json")
    with open(config_path, 'w') as f:
        json.dump(
            {
                'feature_columns': FEATURE_COLUMNS,
                'zscore_denominator': ZSCORE_DENOMINATOR,
            },
            f,
            indent=2,
        )

    print(f"[+] All models and verified metrics saved to {models_dir}")
    return all_metrics


if __name__ == '__main__':
    train_and_evaluate()
