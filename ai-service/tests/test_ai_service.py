"""
Automated Unit & Integration Test Suite for DCARE AI Service.
Covers:
- Document text extraction, classification, and regex entity parsing
- Per-document and cross-document consistency reconciliation (including multi-doc conflict detection)
- Duplicate SHA-256 hash and cross-claim invoice reuse detection
- Manual correction overrides
- Multi-model RiskEngine (XGBoost + Random Forest + Isolation Forest) & TreeSHAP explainability
- FastAPI endpoint contracts and path-traversal security enforcement
"""

import os
import sys
import pytest
from fastapi.testclient import TestClient

AI_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT_ROOT = os.path.dirname(AI_DIR)
DEMO_DOCS_DIR = os.path.join(PROJECT_ROOT, "datasets", "demo_documents")

sys.path.insert(0, AI_DIR)

from preprocessing.document_processor import (
    extract_text_from_file,
    classify_document,
    extract_structured_fields,
)
from preprocessing.consistency_engine import ConsistencyEngine
from inference.risk_engine import RiskEngine
from app.main import app


def test_document_extraction_scenario1_pdfs():
    inv_path = os.path.join(DEMO_DOCS_DIR, "scenario1_repair_invoice.pdf")
    raw_text, conf = extract_text_from_file(inv_path)
    assert len(raw_text) > 50
    assert conf >= 0.90
    doc_type = classify_document(raw_text)
    assert doc_type == "REPAIR_INVOICE"
    fields = extract_structured_fields(raw_text, doc_type)
    assert fields["invoice_number"] == "INV-2026-891"
    assert fields["vehicle_number"] == "MH-02-CB-4091"
    assert fields["invoice_amount"] == 18500.0


def test_consistency_engine_detects_per_document_conflict_even_when_another_doc_matches():
    """Regression test: ensures Claim Form matching date does not hide Accident Report mismatch."""
    claim_data = {
        "policy_number": "POL-99281",
        "vehicle_number": "MH-02-CB-4091",
        "incident_date": "2026-08-12",
        "claimed_amount": 42000.0,
        "invoice_number": "INV-2026-902",
    }
    documents = [
        {
            "document_type": "ACCIDENT_REPORT",
            "file_hash": "hash_aaa",
            "extracted_fields": {
                "policy_number": "POL-99281",
                "vehicle_number": "MH-02-CB-4091",
                "incident_date": "2026-08-14",  # Mismatch!
            },
        },
        {
            "document_type": "CLAIM_FORM",
            "file_hash": "hash_bbb",
            "extracted_fields": {
                "policy_number": "POL-99281",
                "vehicle_number": "MH-02-CB-4091",
                "incident_date": "2026-08-12",  # Matches claim (previously overwrote mismatch)
            },
        },
        {
            "document_type": "REPAIR_INVOICE",
            "file_hash": "hash_ccc",
            "extracted_fields": {
                "vehicle_number": "MH-02-CB-4091",
                "invoice_number": "INV-2026-902",
                "invoice_amount": 49500.0,  # Mismatch!
            },
        },
    ]

    result = ConsistencyEngine.evaluate(claim_data, documents, {})
    assert result["mismatch_count"] == 2
    rule_names = {v["rule_name"] for v in result["validations"] if v["status"] in ("FAILED", "WARNING")}
    assert "DOCUMENT_DATE_MISMATCH" in rule_names
    assert "CLAIM_AMOUNT_INVOICE_MISMATCH" in rule_names
    amt_val = next(v for v in result["validations"] if v["rule_name"] == "CLAIM_AMOUNT_INVOICE_MISMATCH")
    assert "₹49,500.00" in amt_val["detected_value"]
    assert "₹42,000.00" in amt_val["expected_value"]


def test_consistency_engine_manual_correction_override():
    claim_data = {
        "policy_number": "POL-99281",
        "vehicle_number": "MH-02-CB-4091",
        "incident_date": "2026-08-12",
        "claimed_amount": 42000.0,
        "invoice_number": "INV-2026-902",
    }
    documents = [
        {
            "document_type": "ACCIDENT_REPORT",
            "file_hash": "hash_aaa",
            "extracted_fields": {"incident_date": "2026-08-14"},
        }
    ]
    res_corrected = ConsistencyEngine.evaluate(
        claim_data, documents, {}, manual_corrections={"incident_date": "2026-08-12"}
    )
    assert res_corrected["mismatch_count"] == 0


def test_consistency_engine_duplicate_and_invoice_reuse():
    claim_data = {
        "policy_number": "POL-99281",
        "vehicle_number": "MH-02-CB-4091",
        "incident_date": "2026-08-25",
        "claimed_amount": 18500.0,
        "invoice_number": "INV-2026-891",
        "reused_invoices": [
            {"invoice_number": "INV-2026-891", "other_claim_number": "CLM-1001"}
        ],
    }
    documents = [
        {
            "document_type": "REPAIR_INVOICE",
            "file_hash": "samehash1234567890",
            "cross_claim_duplicate": True,
            "duplicate_claim_id": "prev-claim-uuid",
            "extracted_fields": {"invoice_number": "INV-2026-891"},
        }
    ]
    res = ConsistencyEngine.evaluate(claim_data, documents, {})
    assert res["duplicate_indicator"] == 1
    assert res["invoice_reuse_indicator"] == 1
    assert any(e["type"] == "DUPLICATE_INVOICE" for e in res["evidence"])
    assert any(e["type"] == "DUPLICATE_DOCUMENT" for e in res["evidence"])


def test_risk_engine_low_vs_high_risk_and_shap():
    models_dir = os.path.join(PROJECT_ROOT, "models")
    engine = RiskEngine(models_dir)

    clean_features = {
        "claim_amount": 18500.0,
        "historical_avg_amount": 22000.0,
        "amount_deviation": -3500.0,
        "claim_amount_zscore": -0.23,
        "claim_frequency_90d": 0,
        "days_since_last_claim": 420,
        "previous_claim_count": 0,
        "garage_repeat_count": 0,
        "document_mismatch_count": 0,
        "duplicate_indicator": 0,
        "invoice_reuse_indicator": 0,
        "policy_age_days": 540,
        "incident_to_claim_delay_days": 2,
    }
    clean_res = engine.assess_claim(
        clean_features,
        {"mismatch_count": 0, "duplicate_indicator": 0, "invoice_reuse_indicator": 0, "validations": [], "evidence": []},
    )
    assert clean_res["risk_level"] == "LOW"
    assert clean_res["risk_score"] < 30.0
    assert "xgb_prob" in clean_res and "rf_prob" in clean_res
    assert len(clean_res["shap_summary"]["top_contributors"]) > 0

    fraud_features = {
        "claim_amount": 128000.0,
        "historical_avg_amount": 20000.0,
        "amount_deviation": 108000.0,
        "claim_amount_zscore": 7.2,
        "claim_frequency_90d": 3,
        "days_since_last_claim": 12,
        "previous_claim_count": 4,
        "garage_repeat_count": 2,
        "document_mismatch_count": 2,
        "duplicate_indicator": 1,
        "invoice_reuse_indicator": 1,
        "policy_age_days": 45,
        "incident_to_claim_delay_days": 28,
    }
    fraud_res = engine.assess_claim(
        fraud_features,
        {"mismatch_count": 2, "duplicate_indicator": 1, "invoice_reuse_indicator": 1, "validations": [], "evidence": []},
    )
    assert fraud_res["risk_level"] in ("HIGH", "CRITICAL")
    assert fraud_res["risk_score"] >= 78.0


def test_fastapi_endpoints_and_path_traversal_protection():
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "UP"

        # Path traversal attempt must be rejected with 403
        bad_ocr = client.post("/ocr", json={"file_path": "/etc/passwd", "document_type": "OTHER"})
        assert bad_ocr.status_code == 403

        # Valid demo PDF path succeeds
        valid_pdf = os.path.join(DEMO_DOCS_DIR, "scenario1_repair_invoice.pdf")
        ok_ocr = client.post("/ocr", json={"file_path": valid_pdf, "document_type": "REPAIR_INVOICE"})
        assert ok_ocr.status_code == 200
        assert ok_ocr.json()["fields"]["invoice_number"] == "INV-2026-891"
