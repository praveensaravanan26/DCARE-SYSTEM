"""
DCARE AI Service - FastAPI Application
Provides REST endpoints for OCR, document intelligence, consistency verification,
hybrid ML risk scoring (XGBoost + Random Forest + Isolation Forest), and TreeSHAP explainability.
"""

import os
import sys
from contextlib import asynccontextmanager

# Ensure local imports resolve
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any, List, Optional

from preprocessing.document_processor import extract_text_from_file, classify_document, extract_structured_fields
from preprocessing.consistency_engine import ConsistencyEngine
from inference.risk_engine import RiskEngine

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELS_DIR = os.environ.get("DCARE_MODELS_DIR", os.path.join(PROJECT_ROOT, "models"))
UPLOAD_DIR = os.path.realpath(os.environ.get("DCARE_UPLOAD_DIR", os.path.join(PROJECT_ROOT, "uploaded-documents")))
DEMO_DOCS_DIR = os.path.realpath(os.path.join(PROJECT_ROOT, "datasets", "demo_documents"))
ALLOWED_OCR_DIRS = [UPLOAD_DIR, DEMO_DOCS_DIR]

CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "DCARE_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080,http://127.0.0.1:8080",
    ).split(",")
    if origin.strip()
]

risk_engine = None


def _is_path_allowed(file_path: str) -> bool:
    """Prevents directory traversal by ensuring OCR only reads inside approved document directories."""
    resolved = os.path.realpath(file_path)
    for base in ALLOWED_OCR_DIRS:
        try:
            if os.path.commonpath([resolved, base]) == base:
                return True
        except ValueError:
            continue
    return False


@asynccontextmanager
async def lifespan(app: FastAPI):
    global risk_engine
    try:
        risk_engine = RiskEngine(MODELS_DIR)
        print("[+] DCARE AI Models & SHAP Engine Loaded Successfully.")
    except Exception as e:
        print(f"[!] Warning: Could not initialize RiskEngine on startup: {e}")
    yield


app = FastAPI(
    title="DCARE AI & Document Intelligence Service",
    description="Automated Insurance Claim Processing, Document Intelligence, Cross-Document Consistency & Explainable Risk Evaluation",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/")
def root():
    return {
        "service": "DCARE AI & Document Intelligence Service",
        "version": "1.1.0",
        "status": "UP",
        "models_loaded": risk_engine is not None,
        "docs_url": "/docs",
    }


class OcrRequest(BaseModel):
    file_path: str
    document_type: Optional[str] = "OTHER"


class FullAssessmentRequest(BaseModel):
    claim_id: str
    claim_number: str
    policy_number: str
    vehicle_number: str
    incident_date: str
    claimed_amount: float
    garage_name: Optional[str] = ""
    invoice_number: Optional[str] = ""
    documents: List[Dict[str, Any]] = []
    extracted_fields: Dict[str, Any] = {}
    manual_corrections: Dict[str, Any] = {}
    historical_features: Dict[str, Any] = {}
    reused_invoices: List[Dict[str, Any]] = []


@app.get("/health")
def health_check():
    return {
        "status": "UP",
        "service": "DCARE AI Service",
        "models_loaded": risk_engine is not None,
    }


@app.post("/ocr")
def process_ocr(req: OcrRequest):
    if not _is_path_allowed(req.file_path):
        raise HTTPException(
            status_code=403,
            detail="Access denied: file_path must reside inside approved document storage directories.",
        )

    if not os.path.exists(req.file_path):
        raise HTTPException(status_code=404, detail=f"File not found: {req.file_path}")

    raw_text, confidence = extract_text_from_file(req.file_path)
    doc_type = classify_document(raw_text, req.document_type)
    fields = extract_structured_fields(raw_text, doc_type)

    return {
        "raw_text": raw_text,
        "document_type": doc_type,
        "confidence": confidence,
        "fields": fields,
    }


@app.post("/extract")
def extract_fields_endpoint(payload: Dict[str, Any] = Body(...)):
    raw_text = payload.get("raw_text", "")
    doc_type = payload.get("document_type", "OTHER")
    fields = extract_structured_fields(raw_text, doc_type)
    return {"fields": fields}


@app.post("/validate")
def validate_consistency_endpoint(payload: Dict[str, Any] = Body(...)):
    claim_data = payload.get("claim_data", {})
    documents = payload.get("documents", [])
    extracted_fields = payload.get("extracted_fields", {})
    manual_corrections = payload.get("manual_corrections", {})

    results = ConsistencyEngine.evaluate(claim_data, documents, extracted_fields, manual_corrections)
    return results


@app.post("/full-assessment")
def full_assessment_endpoint(req: FullAssessmentRequest):
    global risk_engine
    if risk_engine is None:
        risk_engine = RiskEngine(MODELS_DIR)

    claim_dict = {
        'claim_id': req.claim_id,
        'claim_number': req.claim_number,
        'policy_number': req.policy_number,
        'vehicle_number': req.vehicle_number,
        'incident_date': req.incident_date,
        'claimed_amount': req.claimed_amount,
        'garage_name': req.garage_name,
        'invoice_number': req.invoice_number,
        'reused_invoices': req.reused_invoices,
    }

    # 1. Run per-document & cross-document consistency engine
    cross_doc_res = ConsistencyEngine.evaluate(
        claim_dict,
        req.documents,
        req.extracted_fields,
        req.manual_corrections,
    )

    # 2. Synthesize aligned feature vector for ML models (same z-score denominator as training)
    hist = req.historical_features
    hist_avg = float(hist.get('historical_avg_amount', 25000.0))
    amount_dev = float(req.claimed_amount) - hist_avg
    zscore_denom = getattr(risk_engine, 'zscore_denominator', 15000.0)
    zscore = float(hist.get('claim_amount_zscore', 0.0))
    if zscore == 0.0 and amount_dev != 0.0:
        zscore = round(amount_dev / zscore_denom, 4)

    features = {
        'claim_amount': float(req.claimed_amount),
        'historical_avg_amount': hist_avg,
        'amount_deviation': amount_dev,
        'claim_amount_zscore': float(zscore),
        'claim_frequency_90d': int(hist.get('claim_frequency_90d', 0)),
        'days_since_last_claim': int(hist.get('days_since_previous_claim', 365)),
        'previous_claim_count': int(hist.get('previous_claim_count', 0)),
        'garage_repeat_count': int(hist.get('garage_repeat_count', 0)),
        'document_mismatch_count': int(cross_doc_res['mismatch_count']),
        'duplicate_indicator': int(cross_doc_res['duplicate_indicator']),
        'invoice_reuse_indicator': int(cross_doc_res['invoice_reuse_indicator']),
        'policy_age_days': int(hist.get('policy_age_days', 420)),
        'incident_to_claim_delay_days': int(hist.get('incident_to_claim_delay_days', 2)),
    }

    # 3. Run multi-model ensemble assessment and TreeSHAP explainability
    assessment = risk_engine.assess_claim(features, cross_doc_res)
    return assessment


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
