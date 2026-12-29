# Chapter 5: Machine Learning & Predictive Methodology

## 5.1 Synthetic Benchmark Dataset Design
To evaluate DCARE in accordance with rigorous academic standards without exposing proprietary policyholder PII, a realistic synthetic benchmark dataset of **6,000 motor insurance claims** was generated in `datasets/controlled_synthetic_insurance_claims.csv`.

### Statistical Distribution & Feature Design:
1. `claim_amount` — Log-normally distributed claim amounts ($500 to $150,000).
2. `historical_avg_amount` — Customer baseline claim expenditure.
3. `amount_deviation` — Difference between claimed amount and historical mean.
4. `claim_amount_zscore` — Standardized Z-score deviation relative to portfolio variance.
5. `claim_frequency_90d` — Number of claims submitted by policyholder within preceding 90 days.
6. `days_since_last_claim` — Temporal interval since prior claim filing.
7. `previous_claim_count` — Total cumulative historical claims.
8. `garage_repeat_count` — Repeated usage of the same repair workshop.
9. `document_mismatch_count` — Inconsistencies detected across submitted documents.
10. `duplicate_indicator` — Cryptographic file hash collision flag (0 or 1).
11. `invoice_reuse_indicator` — Multiple claims referencing the same invoice number.
12. `policy_age_days` — Tenure of policy prior to incident.
13. `incident_to_claim_delay_days` — Latency between incident occurrence and claim filing.

---

## 5.2 Multi-Model Architecture
DCARE employs a hybrid ensemble combining supervised and unsupervised models:

### 1. Supervised XGBoost Classifier (`XGBClassifier`)
- **Objective:** `binary:logistic`
- **Hyperparameters:** `n_estimators=180`, `max_depth=5`, `learning_rate=0.06`, `subsample=0.85`, `colsample_bytree=0.85`, `min_child_weight=3`, `reg_lambda=1.5`
- **Role:** Primary non-linear discriminator (70% supervised ensemble weight) and TreeSHAP explanation target.

### 2. Supervised Random Forest Classifier (`RandomForestClassifier`)
- **Hyperparameters:** `n_estimators=160`, `max_depth=10`, `min_samples_leaf=3`, `class_weight='balanced'`
- **Role:** Secondary bagging ensemble (30% supervised ensemble weight) providing variance reduction and probability calibration.

### 3. Unsupervised Isolation Forest (`IsolationForest`)
- **Hyperparameters:** `n_estimators=150`, `contamination=0.2137`
- **Role:** Outlier detection engine isolating novel, unseen multi-variate fraud patterns without reliance on historical labels.

### 4. Linear & Kernel Baselines (`LogisticRegression`, `SVC-RBF`)
- Trained and cross-validated on the exact same scaled 80/20 split to establish rigorous comparative baselines.

---

## 5.3 Model Evaluation Metrics
Evaluated on a stratified 80/20 split (4,800 train / 1,200 test) and 5-Fold Stratified Cross-Validation (`models/model_metrics.json`):

| Model | Accuracy | Precision | Recall | F1-Score | Test ROC-AUC | 5-Fold CV AUC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Logistic Regression (Baseline) | 94.25% | 85.28% | 88.28% | 0.8676 | 0.9457 | 0.9494 |
| SVM (RBF Baseline) | 95.42% | 90.69% | 87.50% | 0.8907 | 0.9476 | 0.9523 |
| **Random Forest (30% Ensemble)** | **96.00%** | **91.27%** | **89.84%** | **0.9055** | **0.9471** | **0.9532** |
| **XGBoost (70% Primary + SHAP)** | **95.83%** | **91.20%** | **89.06%** | **0.9012** | **0.9481** | **0.9530** |
| Isolation Forest (Unsupervised) | 86.33% | 67.97% | 67.97% | 0.6797 | 0.8837 | — |
