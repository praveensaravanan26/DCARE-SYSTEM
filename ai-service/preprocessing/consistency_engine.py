"""
DCARE Cross-Document Consistency Engine
Performs true per-document and document-to-document reconciliation:
1. Cryptographic SHA-256 Duplicate File Detection (same-claim & cross-claim)
2. Cross-Claim Invoice Number Multi-Use Detection
3. Policy Number Alignment (per document vs Claim & across documents)
4. Incident Date Reconciliation (Claim vs Claim Form vs Accident Report & doc-to-doc)
5. Financial Amount Reconciliation (Claimed Amount vs Repair Invoice / Estimate)
6. Vehicle Registration Plate Alignment (per document vs Claim & doc-to-doc)
7. Invoice Number Consistency (Claim vs Repair Invoice)

Honors manual reviewer overrides (`manual_corrections`) when staff correct OCR errors.
"""

from typing import List, Dict, Any, Tuple


def _norm_str(val: Any) -> str:
    return str(val).strip().upper() if val is not None else ""


def _norm_vehicle(val: Any) -> str:
    return str(val).replace('-', '').replace(' ', '').strip().upper() if val is not None else ""


def _format_inr(amount: float) -> str:
    """Formats a float in Indian Rupees with Indian lakh/crore grouping (e.g. ₹1,28,000.00)."""
    sign = "-" if amount < 0 else ""
    whole, frac = f"{abs(amount):.2f}".split(".")
    if len(whole) > 3:
        last3 = whole[-3:]
        rest = whole[:-3]
        groups = []
        while len(rest) > 2:
            groups.append(rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.append(rest)
        whole = ",".join(reversed(groups)) + "," + last3
    return f"{sign}₹{whole}.{frac}"


def _parse_amount(val: Any) -> float:
    cleaned = str(val).replace('₹', '').replace('$', '').replace('Rs.', '').replace('Rs', '').replace('INR', '').replace(',', '').strip()
    return float(cleaned)


def _collect_field_occurrences(
    documents: List[Dict[str, Any]],
    extracted_fields: Dict[str, Any],
    manual_corrections: Dict[str, Any],
    field_name: str,
) -> List[Tuple[str, Any]]:
    """
    Collects (source_doc_type, value) pairs across all uploaded documents.
    If a reviewer submitted a MANUAL_CORRECTION for `field_name`, it overrides raw OCR
    entries so verified human corrections resolve OCR typos.
    Falls back to flat `extracted_fields` when per-document fields are absent.
    """
    if manual_corrections and field_name in manual_corrections:
        val = manual_corrections[field_name]
        if val is not None and str(val).strip() != "":
            return [("MANUAL_CORRECTION", val)]

    occurrences: List[Tuple[str, Any]] = []
    for doc in documents or []:
        dtype = doc.get('document_type', 'DOCUMENT')
        doc_fields = doc.get('extracted_fields') or {}
        if field_name in doc_fields and doc_fields[field_name] not in (None, ""):
            occurrences.append((dtype, doc_fields[field_name]))

    if not occurrences and extracted_fields and field_name in extracted_fields:
        val = extracted_fields[field_name]
        if val not in (None, ""):
            occurrences.append(("DOCUMENT", val))

    return occurrences


class ConsistencyEngine:
    @staticmethod
    def evaluate(
        claim_data: Dict[str, Any],
        documents: List[Dict[str, Any]],
        extracted_fields: Dict[str, Any],
        manual_corrections: Dict[str, Any] = None,
    ) -> Dict[str, Any]:
        manual_corrections = manual_corrections or {}
        validations = []
        evidence = []
        mismatch_count = 0
        duplicate_indicator = 0
        invoice_reuse_indicator = 0

        claim_incident_date = str(claim_data.get('incident_date') or '').strip()
        claim_amount = float(claim_data.get('claimed_amount', 0.0))
        claim_vehicle_raw = str(claim_data.get('vehicle_number', '') or '').strip()
        claim_vehicle = _norm_vehicle(claim_vehicle_raw)
        claim_policy = _norm_str(claim_data.get('policy_number', ''))
        claim_invoice = _norm_str(claim_data.get('invoice_number', ''))

        # ------------------------------------------------------------------
        # 1. Cryptographic Document Hash Duplicates (within & across claims)
        # ------------------------------------------------------------------
        seen_hashes: Dict[str, str] = {}
        for doc in documents or []:
            fhash = doc.get('file_hash')
            dtype = doc.get('document_type', 'DOCUMENT')
            if doc.get('cross_claim_duplicate'):
                duplicate_indicator = 1
                dup_claim_id = doc.get('duplicate_claim_id', 'prior claim')
                validations.append({
                    'rule_name': 'CROSS_CLAIM_DUPLICATE_DOCUMENT',
                    'category': 'DUPLICATE_DETECTION',
                    'status': 'FAILED',
                    'severity': 'CRITICAL',
                    'description': f"Identical SHA-256 document hash previously submitted under another claim ({str(dup_claim_id)[:8]}...).",
                    'detected_value': (fhash[:16] + "...") if fhash else 'MATCH',
                    'expected_value': 'Unique Document Across Claims',
                    'source_document_type': dtype,
                    'target_document_type': 'PRIOR_CLAIM',
                })
                evidence.append({
                    'type': 'DUPLICATE_DOCUMENT',
                    'description': f"Exact file hash collision detected between {dtype} and an existing document in another claim ({str(dup_claim_id)[:8]}...).",
                    'severity': 'CRITICAL',
                    'source_doc': dtype,
                    'source_field': 'file_hash_sha256',
                    'detected_value': (fhash[:16] + "...") if fhash else 'DUPLICATE',
                    'expected_value': 'Distinct File Hash',
                    'contribution': 30.0,
                })
            if fhash and fhash in seen_hashes:
                duplicate_indicator = 1
                validations.append({
                    'rule_name': 'DUPLICATE_DOCUMENT_HASH',
                    'category': 'DUPLICATE_DETECTION',
                    'status': 'FAILED',
                    'severity': 'HIGH',
                    'description': f"Identical cryptographic file hash detected for {dtype} and {seen_hashes[fhash]}. Duplicate upload indicator.",
                    'detected_value': fhash[:16] + "...",
                    'expected_value': 'Unique Document Hash',
                    'source_document_type': dtype,
                    'target_document_type': seen_hashes[fhash],
                })
                evidence.append({
                    'type': 'DUPLICATE_DOCUMENT',
                    'description': f"Cryptographic file hash collision detected across uploaded documents ({dtype} vs {seen_hashes[fhash]}).",
                    'severity': 'HIGH',
                    'source_doc': dtype,
                    'source_field': 'file_hash_sha256',
                    'detected_value': fhash[:16] + "...",
                    'expected_value': 'Distinct File Hash',
                    'contribution': 25.0,
                })
            elif fhash:
                seen_hashes[fhash] = dtype

        # ------------------------------------------------------------------
        # 1b. Cross-Claim Invoice Number Reuse
        # ------------------------------------------------------------------
        reused_invoices = claim_data.get('reused_invoices') or []
        for reused in reused_invoices:
            inv_num = reused.get('invoice_number', '')
            other_claim = reused.get('other_claim_number', 'prior claim')
            invoice_reuse_indicator = 1
            validations.append({
                'rule_name': 'INVOICE_NUMBER_REUSE',
                'category': 'DUPLICATE_DETECTION',
                'status': 'FAILED',
                'severity': 'CRITICAL',
                'description': f"Invoice number {inv_num} was already submitted on prior claim {other_claim}. Possible duplicate billing.",
                'detected_value': str(inv_num),
                'expected_value': 'Unique Invoice Number',
                'source_document_type': 'REPAIR_INVOICE',
                'target_document_type': 'PRIOR_CLAIM',
            })
            evidence.append({
                'type': 'DUPLICATE_INVOICE',
                'description': f"Invoice reference {inv_num} collides with existing claim {other_claim}.",
                'severity': 'CRITICAL',
                'source_doc': 'REPAIR_INVOICE',
                'source_field': 'invoice_number',
                'detected_value': str(inv_num),
                'expected_value': f"Not used on {other_claim}",
                'contribution': 28.0,
            })

        # ------------------------------------------------------------------
        # 2. Policy Number Consistency (Per-Document & Cross-Document)
        # ------------------------------------------------------------------
        policy_occ = _collect_field_occurrences(documents, extracted_fields, manual_corrections, 'policy_number')
        if policy_occ and claim_policy:
            pol_mismatches = [(src, _norm_str(v)) for src, v in policy_occ if _norm_str(v) != claim_policy]
            if pol_mismatches:
                for src, bad_pol in pol_mismatches:
                    mismatch_count += 1
                    validations.append({
                        'rule_name': 'POLICY_NUMBER_MISMATCH',
                        'category': 'CROSS_DOCUMENT_CONSISTENCY',
                        'status': 'FAILED',
                        'severity': 'HIGH',
                        'description': f"Policy number mismatch: Claim specifies {claim_policy} while {src} lists {bad_pol}.",
                        'detected_value': bad_pol,
                        'expected_value': claim_policy,
                        'source_document_type': src,
                        'target_document_type': 'CLAIM',
                    })
                    evidence.append({
                        'type': 'DOCUMENT_MISMATCH',
                        'description': f"Policy reference discrepancy in {src} ({bad_pol} vs {claim_policy}).",
                        'severity': 'HIGH',
                        'source_doc': src,
                        'source_field': 'policy_number',
                        'detected_value': bad_pol,
                        'expected_value': claim_policy,
                        'contribution': 20.0,
                    })
            else:
                validations.append({
                    'rule_name': 'POLICY_NUMBER_MISMATCH',
                    'category': 'CROSS_DOCUMENT_CONSISTENCY',
                    'status': 'PASSED',
                    'severity': 'LOW',
                    'description': f"Policy number ({claim_policy}) verified consistently across {len(policy_occ)} document(s).",
                    'detected_value': claim_policy,
                    'expected_value': claim_policy,
                    'source_document_type': 'ALL',
                    'target_document_type': 'ALL',
                })

        # ------------------------------------------------------------------
        # 3. Incident Date Consistency (Per-Document vs Claim & Doc-vs-Doc)
        # ------------------------------------------------------------------
        date_occ = _collect_field_occurrences(documents, extracted_fields, manual_corrections, 'incident_date')
        if date_occ and claim_incident_date:
            date_mismatches = [(src, str(v).strip()) for src, v in date_occ if str(v).strip() != claim_incident_date]
            if date_mismatches:
                seen_date_pairs = set()
                for src, bad_date in date_mismatches:
                    # Identify the peer doc that matches claim_incident_date if present
                    peer_doc = next((s for s, v in date_occ if str(v).strip() == claim_incident_date), 'CLAIM_FORM')
                    pair_key = (src, bad_date)
                    if pair_key in seen_date_pairs:
                        continue
                    seen_date_pairs.add(pair_key)
                    mismatch_count += 1
                    validations.append({
                        'rule_name': 'DOCUMENT_DATE_MISMATCH',
                        'category': 'CROSS_DOCUMENT_CONSISTENCY',
                        'status': 'WARNING',
                        'severity': 'MEDIUM',
                        'description': f"Incident date in {src} ({bad_date}) differs from {peer_doc} / Claim ({claim_incident_date}). Verification required.",
                        'detected_value': bad_date,
                        'expected_value': claim_incident_date,
                        'source_document_type': src,
                        'target_document_type': peer_doc,
                    })
                    evidence.append({
                        'type': 'DOCUMENT_MISMATCH',
                        'description': f"Date discrepancy detected: {peer_doc} indicates {claim_incident_date} while {src} shows {bad_date}.",
                        'severity': 'MEDIUM',
                        'source_doc': src,
                        'source_field': 'incident_date',
                        'detected_value': bad_date,
                        'expected_value': claim_incident_date,
                        'contribution': 18.0,
                    })
            else:
                validations.append({
                    'rule_name': 'DOCUMENT_DATE_MISMATCH',
                    'category': 'CROSS_DOCUMENT_CONSISTENCY',
                    'status': 'PASSED',
                    'severity': 'LOW',
                    'description': f"Incident dates align across all {len(date_occ)} supporting document(s) ({claim_incident_date}).",
                    'detected_value': claim_incident_date,
                    'expected_value': claim_incident_date,
                    'source_document_type': 'ALL',
                    'target_document_type': 'ALL',
                })

        # ------------------------------------------------------------------
        # 4. Financial Amount Consistency (Claimed Amount vs Repair Invoice)
        # ------------------------------------------------------------------
        inv_amt_occ = _collect_field_occurrences(documents, extracted_fields, manual_corrections, 'invoice_amount')
        if inv_amt_occ:
            amt_mismatches = []
            for src, v in inv_amt_occ:
                try:
                    amt_val = _parse_amount(v)
                except ValueError:
                    continue
                diff = abs(amt_val - claim_amount)
                if diff > 100.0:
                    amt_mismatches.append((src, amt_val, diff))
            if amt_mismatches:
                for src, amt_val, diff in amt_mismatches:
                    mismatch_count += 1
                    validations.append({
                        'rule_name': 'CLAIM_AMOUNT_INVOICE_MISMATCH',
                        'category': 'AMOUNT_TOLERANCE',
                        'status': 'WARNING',
                        'severity': 'MEDIUM',
                        'description': f"Claimed amount ({_format_inr(claim_amount)}) deviates from {src} total ({_format_inr(amt_val)}) by {_format_inr(diff)}.",
                        'detected_value': _format_inr(amt_val),
                        'expected_value': _format_inr(claim_amount),
                        'source_document_type': src,
                        'target_document_type': 'CLAIM_FORM',
                    })
                    evidence.append({
                        'type': 'DOCUMENT_MISMATCH',
                        'description': f"Amount variance of {_format_inr(diff)} detected between claimed amount and {src}.",
                        'severity': 'MEDIUM',
                        'source_doc': src,
                        'source_field': 'invoice_amount',
                        'detected_value': _format_inr(amt_val),
                        'expected_value': _format_inr(claim_amount),
                        'contribution': 15.0,
                    })
            else:
                first_amt = _parse_amount(inv_amt_occ[0][1])
                validations.append({
                    'rule_name': 'CLAIM_AMOUNT_INVOICE_MISMATCH',
                    'category': 'AMOUNT_TOLERANCE',
                    'status': 'PASSED',
                    'severity': 'LOW',
                    'description': f"Claimed amount reconciles with Repair Invoice ({_format_inr(claim_amount)}).",
                    'detected_value': _format_inr(first_amt),
                    'expected_value': _format_inr(claim_amount),
                    'source_document_type': inv_amt_occ[0][0],
                    'target_document_type': 'CLAIM_FORM',
                })

        # ------------------------------------------------------------------
        # 5. Vehicle Registration Plate Alignment (Per-Document & Doc-vs-Doc)
        # ------------------------------------------------------------------
        veh_occ = _collect_field_occurrences(documents, extracted_fields, manual_corrections, 'vehicle_number')
        if veh_occ and claim_vehicle:
            veh_mismatches = [(src, str(v).strip()) for src, v in veh_occ if _norm_vehicle(v) != claim_vehicle]
            if veh_mismatches:
                for src, bad_veh in veh_mismatches:
                    mismatch_count += 1
                    validations.append({
                        'rule_name': 'VEHICLE_REGISTRATION_MISMATCH',
                        'category': 'CROSS_DOCUMENT_CONSISTENCY',
                        'status': 'FAILED',
                        'severity': 'HIGH',
                        'description': f"Vehicle registration mismatch: Claim indicates {claim_vehicle_raw} while {src} contains {bad_veh}.",
                        'detected_value': bad_veh,
                        'expected_value': claim_vehicle_raw,
                        'source_document_type': src,
                        'target_document_type': 'CLAIM',
                    })
                    evidence.append({
                        'type': 'DOCUMENT_MISMATCH',
                        'description': f"Discrepancy in vehicle registration number in {src} ({bad_veh} vs {claim_vehicle_raw}).",
                        'severity': 'HIGH',
                        'source_doc': src,
                        'source_field': 'vehicle_number',
                        'detected_value': bad_veh,
                        'expected_value': claim_vehicle_raw,
                        'contribution': 22.0,
                    })
            else:
                validations.append({
                    'rule_name': 'VEHICLE_REGISTRATION_MISMATCH',
                    'category': 'CROSS_DOCUMENT_CONSISTENCY',
                    'status': 'PASSED',
                    'severity': 'LOW',
                    'description': f"Vehicle registration number ({claim_vehicle_raw}) verified across {len(veh_occ)} document(s).",
                    'detected_value': claim_vehicle_raw,
                    'expected_value': claim_vehicle_raw,
                    'source_document_type': 'ALL',
                    'target_document_type': 'ALL',
                })

        # ------------------------------------------------------------------
        # 6. Invoice Number Alignment (Claim vs Repair Invoice)
        # ------------------------------------------------------------------
        inv_num_occ = _collect_field_occurrences(documents, extracted_fields, manual_corrections, 'invoice_number')
        if inv_num_occ and claim_invoice:
            inv_mismatches = [(src, _norm_str(v)) for src, v in inv_num_occ if _norm_str(v) != claim_invoice]
            if inv_mismatches:
                for src, bad_inv in inv_mismatches:
                    mismatch_count += 1
                    validations.append({
                        'rule_name': 'INVOICE_NUMBER_MISMATCH',
                        'category': 'CROSS_DOCUMENT_CONSISTENCY',
                        'status': 'WARNING',
                        'severity': 'MEDIUM',
                        'description': f"Entered invoice number ({claim_invoice}) differs from {src} invoice number ({bad_inv}).",
                        'detected_value': bad_inv,
                        'expected_value': claim_invoice,
                        'source_document_type': src,
                        'target_document_type': 'CLAIM_FORM',
                    })
                    evidence.append({
                        'type': 'DOCUMENT_MISMATCH',
                        'description': f"Invoice reference mismatch in {src}: {bad_inv} vs {claim_invoice}.",
                        'severity': 'MEDIUM',
                        'source_doc': src,
                        'source_field': 'invoice_number',
                        'detected_value': bad_inv,
                        'expected_value': claim_invoice,
                        'contribution': 12.0,
                    })
            else:
                validations.append({
                    'rule_name': 'INVOICE_NUMBER_MISMATCH',
                    'category': 'CROSS_DOCUMENT_CONSISTENCY',
                    'status': 'PASSED',
                    'severity': 'LOW',
                    'description': f"Invoice reference ({claim_invoice}) verified consistently across documents.",
                    'detected_value': claim_invoice,
                    'expected_value': claim_invoice,
                    'source_document_type': 'ALL',
                    'target_document_type': 'ALL',
                })

        return {
            'validations': validations,
            'evidence': evidence,
            'mismatch_count': mismatch_count,
            'duplicate_indicator': duplicate_indicator,
            'invoice_reuse_indicator': invoice_reuse_indicator,
        }
