/**
 * DCARE 15-Minute Browser-Only Demo Sandbox Store
 * -------------------------------------------------------------------
 * - Demo logins live strictly inside browser localStorage for 15 minutes.
 * - Zero writes touch the real Spring Boot / PostgreSQL / Redis servers.
 * - Supports full interactive CRUD (claims, documents, OCR edits, risk
 *   scoring, reviews, staff approvals, analytics, and audit logs).
 * - Auto-expires & wipes completely after 15 minutes or on Sign Out.
 */

import { formatCurrency } from './dateFormat';

const STORAGE_KEY = 'dcare_demo_sandbox_v3';
export const DEMO_TTL_MS = 15 * 60 * 1000; // 15 minutes

// In-memory Blob URLs for files uploaded during the current browser demo tab
const demoBlobUrls = new Map();

export const DEMO_PERSONAS = [
  {
    id: 'demo-officer',
    key: 'officer',
    label: 'Claim Officer',
    subtitle: 'Desk Review & STP',
    email: 'officer@demo.local',
    fullName: 'Senior Claim Reviewer',
    role: 'ROLE_CLAIM_OFFICER',
    phoneNumber: '+91-98200-01001',
    accent: '#2563EB'
  },
  {
    id: 'demo-investigator',
    key: 'investigator',
    label: 'Fraud Investigator',
    subtitle: 'SIU & SHAP Review',
    email: 'investigator@demo.local',
    fullName: 'Lead Fraud Analyst',
    role: 'ROLE_FRAUD_INVESTIGATOR',
    phoneNumber: '+91-98200-01002',
    accent: '#EA580C'
  },
  {
    id: 'demo-customer',
    key: 'customer',
    label: 'Policyholder',
    subtitle: 'Submit Claims & PDFs',
    email: 'customer@demo.local',
    fullName: 'Johnathon Doe',
    role: 'ROLE_CUSTOMER',
    phoneNumber: '+91-98200-01003',
    accent: '#16A34A'
  },
  {
    id: 'demo-admin',
    key: 'admin',
    label: 'System Admin',
    subtitle: 'Approvals & Audit',
    email: 'admin@demo.local',
    fullName: 'DCARE Administrator',
    role: 'ROLE_ADMIN',
    phoneNumber: '+91-98200-01000',
    accent: '#7C3AED'
  }
];

const VERIFIED_METRICS = {
  dataset_summary: {
    total_samples: 6000,
    features_count: 13,
    training_samples: 4800,
    test_samples: 1200,
    cv_folds: 5
  },
  logistic_regression: { accuracy: 0.9425, precision: 0.8528, recall: 0.8828, f1: 0.8676, roc_auc: 0.9457, cv_roc_auc_mean: 0.9494 },
  svm_rbf: { accuracy: 0.9542, precision: 0.9069, recall: 0.875, f1: 0.8907, roc_auc: 0.9476, cv_roc_auc_mean: 0.9523 },
  random_forest: { accuracy: 0.96, precision: 0.9127, recall: 0.8984, f1: 0.9055, roc_auc: 0.9471, cv_roc_auc_mean: 0.9532 },
  xgboost: { accuracy: 0.9583, precision: 0.912, recall: 0.8906, f1: 0.9012, roc_auc: 0.9481, cv_roc_auc_mean: 0.953 },
  isolation_forest: { accuracy: 0.8633, precision: 0.6797, recall: 0.6797, f1: 0.6797, roc_auc: 0.8837 }
};

function uid(prefix = 'demo') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildInitialSeed(activeUser) {
  const nowIso = new Date().toISOString();
  const c1 = 'demo-clm-1';
  const c2 = 'demo-clm-2';
  const c3 = 'demo-clm-3';
  const c4 = 'demo-clm-4';
  const c5 = 'demo-clm-5';

  const claims = [
    {
      id: c1,
      claimNumber: 'DEMO-1001',
      policyNumber: 'POL-99281',
      customerId: 'demo-customer',
      claimType: 'ACCIDENT',
      incidentDate: '2026-08-10',
      incidentLocation: 'Outer Ring Road, Mumbai',
      claimedAmount: 18500,
      approvedAmount: 18500,
      description: 'Rear-end collision at low speed near signal. Rear bumper assembly damaged.',
      vehicleNumber: 'MH-02-CB-4091',
      garageName: 'Apex Auto Care Center',
      invoiceNumber: 'INV-2026-891',
      status: 'APPROVED',
      priority: 'NORMAL',
      riskScore: 18.1,
      riskLevel: 'LOW',
      createdAt: nowIso
    },
    {
      id: c5,
      claimNumber: 'DEMO-1005',
      policyNumber: 'POL-99281',
      customerId: 'demo-customer',
      claimType: 'WINDSHIELD',
      incidentDate: '2026-08-22',
      incidentLocation: 'Bandra-Worli Sea Link, Mumbai',
      claimedAmount: 9200,
      approvedAmount: null,
      description: 'Front windshield cracked by stone debris on highway.',
      vehicleNumber: 'MH-02-CB-4091',
      garageName: 'Apex Auto Care Center',
      invoiceNumber: 'INV-2026-955',
      status: 'SUBMITTED',
      priority: 'NORMAL',
      riskScore: 12.4,
      riskLevel: 'LOW',
      createdAt: nowIso
    },
    {
      id: c2,
      claimNumber: 'DEMO-2002',
      policyNumber: 'POL-77410',
      customerId: 'demo-customer-2',
      claimType: 'ACCIDENT',
      incidentDate: '2026-08-12',
      incidentLocation: 'Western Express Highway, Mumbai',
      claimedAmount: 42000,
      approvedAmount: null,
      description: 'Side collision on expressway during heavy rain.',
      vehicleNumber: 'MH-04-DK-7712',
      garageName: 'QuickFix Garage',
      invoiceNumber: 'INV-2026-902',
      status: 'ENHANCED_REVIEW',
      priority: 'HIGH',
      riskScore: 62.0,
      riskLevel: 'HIGH',
      createdAt: nowIso
    },
    {
      id: c3,
      claimNumber: 'DEMO-3003',
      policyNumber: 'POL-88314',
      customerId: 'demo-customer-3',
      claimType: 'ACCIDENT',
      incidentDate: '2026-08-20',
      incidentLocation: 'Electronic City Flyover, Bengaluru',
      claimedAmount: 128000,
      approvedAmount: null,
      description: 'High-speed front impact causing severe engine compartment damage.',
      vehicleNumber: 'KA-01-MJ-8822',
      garageName: 'Metro Motor Works',
      invoiceNumber: 'INV-2026-940',
      status: 'RISK_ASSESSED',
      priority: 'URGENT',
      riskScore: 49.7,
      riskLevel: 'MEDIUM',
      createdAt: nowIso
    },
    {
      id: c4,
      claimNumber: 'DEMO-4004',
      policyNumber: 'POL-66109',
      customerId: 'demo-customer-4',
      claimType: 'ACCIDENT',
      incidentDate: '2026-08-25',
      incidentLocation: 'Anna Salai, Chennai',
      claimedAmount: 18500,
      approvedAmount: null,
      description: 'Duplicate billing submitted for bumper panel replacement.',
      vehicleNumber: 'TN-09-AQ-3319',
      garageName: 'Apex Auto Care Center',
      invoiceNumber: 'INV-2026-891',
      status: 'INVESTIGATION',
      priority: 'HIGH',
      riskScore: 78.0,
      riskLevel: 'HIGH',
      createdAt: nowIso
    }
  ];

  const policies = [
    {
      id: 'demo-pol-1',
      policyNumber: 'POL-99281',
      customerId: 'demo-customer',
      vehicleNumber: 'MH-02-CB-4091',
      policyType: 'COMPREHENSIVE_AUTO',
      coverageAmount: 500000,
      premiumAmount: 18500,
      policyStatus: 'ACTIVE'
    },
    {
      id: 'demo-pol-2',
      policyNumber: 'POL-88314',
      customerId: 'demo-customer-3',
      vehicleNumber: 'KA-01-MJ-8822',
      policyType: 'COMMERCIAL_FLEET',
      coverageAmount: 750000,
      premiumAmount: 32000,
      policyStatus: 'ACTIVE'
    }
  ];

  const documents = [
    { id: 'demo-doc-1', claimId: c1, documentType: 'REPAIR_INVOICE', originalFilename: 'scenario1_repair_invoice.pdf', fileSize: 42180, fileHashSha256: '7c4e9f20a1b83d19a0f7e6c321b54a88912de3f0a6b41c2d9e8f7a6b5c4d3e2f', ocrStatus: 'COMPLETED', createdAt: nowIso },
    { id: 'demo-doc-2', claimId: c1, documentType: 'ACCIDENT_REPORT', originalFilename: 'scenario1_accident_report.pdf', fileSize: 38910, fileHashSha256: '9a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef', ocrStatus: 'COMPLETED', createdAt: nowIso },
    { id: 'demo-doc-3', claimId: c2, documentType: 'ACCIDENT_REPORT', originalFilename: 'scenario2_accident_report_mismatch.pdf', fileSize: 39420, fileHashSha256: '2b8e4c19a7f36d21b9c8e7a6f5d4c3b2a1908172635445362718090a1b2c3d4e', ocrStatus: 'COMPLETED', createdAt: nowIso },
    { id: 'demo-doc-4', claimId: c2, documentType: 'REPAIR_INVOICE', originalFilename: 'scenario2_repair_invoice_mismatch.pdf', fileSize: 43100, fileHashSha256: '5d1f8a3c6e9b2d4f7a0c3e6b9d2f5a8c1e4b7d0f3a6c9e2b5d8f1a4c7e0b3d6f', ocrStatus: 'COMPLETED', createdAt: nowIso },
    { id: 'demo-doc-5', claimId: c4, documentType: 'REPAIR_INVOICE', originalFilename: 'scenario4_duplicate_invoice.pdf', fileSize: 41890, fileHashSha256: '3f9a1c7e5b2d8f0a4c6e9b1d3f5a7c9e0b2d4f6a8c0e2b4d6f8a0c2e4b6d8f0a', ocrStatus: 'COMPLETED', createdAt: nowIso }
  ];

  const extractedFields = [
    { id: 'demo-f-1', claimId: c1, documentId: 'demo-doc-1', fieldName: 'invoice_amount', normalizedValue: '18500.0', confidenceScore: 0.98, provenance: 'OCR', isVerified: true },
    { id: 'demo-f-2', claimId: c1, documentId: 'demo-doc-1', fieldName: 'invoice_number', normalizedValue: 'INV-2026-891', confidenceScore: 0.98, provenance: 'OCR', isVerified: true },
    { id: 'demo-f-3', claimId: c2, documentId: 'demo-doc-3', fieldName: 'incident_date', normalizedValue: '2026-08-14', confidenceScore: 0.98, provenance: 'OCR', isVerified: false },
    { id: 'demo-f-4', claimId: c2, documentId: 'demo-doc-4', fieldName: 'invoice_amount', normalizedValue: '49500.0', confidenceScore: 0.98, provenance: 'OCR', isVerified: false },
    { id: 'demo-f-5', claimId: c4, documentId: 'demo-doc-5', fieldName: 'invoice_number', normalizedValue: 'INV-2026-891', confidenceScore: 0.98, provenance: 'OCR', isVerified: false }
  ];

  const shapHigh = JSON.stringify({
    base_value: 0.095,
    top_contributors: [
      { feature_key: 'document_mismatch_count', feature_name: 'Cross-Document Inconsistency Count', value: 2, shap_value: 1.842, abs_shap: 1.842, impact: 'INCREASES_RISK', interpretation: '2 cross-document discrepancies contributed to higher risk scoring.' },
      { feature_key: 'claim_amount_zscore', feature_name: 'Claim Amount Standardized Z-Score', value: 1.57, shap_value: 0.614, abs_shap: 0.614, impact: 'INCREASES_RISK', interpretation: 'Amount variance above baseline elevated the predictive signal.' },
      { feature_key: 'duplicate_indicator', feature_name: 'Duplicate File/Record Indicator', value: 0, shap_value: -0.215, abs_shap: 0.215, impact: 'DECREASES_RISK', interpretation: 'Unique document verification lowered risk signal.' }
    ]
  });

  const shapLow = JSON.stringify({
    base_value: 0.095,
    top_contributors: [
      { feature_key: 'document_mismatch_count', feature_name: 'Cross-Document Inconsistency Count', value: 0, shap_value: -0.912, abs_shap: 0.912, impact: 'DECREASES_RISK', interpretation: 'Document data alignment lowered risk profile.' },
      { feature_key: 'claim_amount_zscore', feature_name: 'Claim Amount Standardized Z-Score', value: -0.43, shap_value: -0.488, abs_shap: 0.488, impact: 'DECREASES_RISK', interpretation: 'Claimed amount is within typical variance for this policy.' },
      { feature_key: 'duplicate_indicator', feature_name: 'Duplicate File/Record Indicator', value: 0, shap_value: -0.195, abs_shap: 0.195, impact: 'DECREASES_RISK', interpretation: 'Unique document verification lowered risk signal.' }
    ]
  });

  const riskByClaim = {
    [c1]: {
      assessment: { overallRiskScore: 18.1, riskLevel: 'LOW', recommendation: 'Eligible for Straight-Through Processing (STP)', shapSummaryJson: shapLow },
      features: { supervisedProb: 0.06, anomalyScore: 22.4, claimAmountZscore: -0.43, claimFrequency90d: 0, documentMismatchCount: 0, duplicateIndicator: 0, garageRepeatCount: 0, incidentToClaimDelayDays: 2 },
      validations: [
        { id: 'v1', ruleName: 'DOCUMENT_DATE_MISMATCH', status: 'PASSED', severity: 'LOW', sourceDocumentType: 'ACCIDENT_REPORT', targetDocumentType: 'CLAIM_FORM', detectedValue: '2026-08-10', expectedValue: '2026-08-10', description: 'Incident dates align across all documents (2026-08-10).' },
        { id: 'v2', ruleName: 'CLAIM_AMOUNT_INVOICE_MISMATCH', status: 'PASSED', severity: 'LOW', sourceDocumentType: 'REPAIR_INVOICE', targetDocumentType: 'CLAIM_FORM', detectedValue: '₹18,500.00', expectedValue: '₹18,500.00', description: 'Claimed amount reconciles with Repair Invoice (₹18,500.00).' }
      ],
      evidence: []
    },
    [c2]: {
      assessment: { overallRiskScore: 62.0, riskLevel: 'HIGH', recommendation: 'Enhanced Investigation Recommended', shapSummaryJson: shapHigh },
      features: { supervisedProb: 0.54, anomalyScore: 48.2, claimAmountZscore: 1.57, claimFrequency90d: 1, documentMismatchCount: 2, duplicateIndicator: 0, garageRepeatCount: 0, incidentToClaimDelayDays: 4 },
      validations: [
        { id: 'v3', ruleName: 'DOCUMENT_DATE_MISMATCH', status: 'WARNING', severity: 'MEDIUM', sourceDocumentType: 'ACCIDENT_REPORT', targetDocumentType: 'CLAIM_FORM', detectedValue: '2026-08-14', expectedValue: '2026-08-12', description: 'Incident date in ACCIDENT_REPORT (2026-08-14) differs from CLAIM_FORM (2026-08-12).' },
        { id: 'v4', ruleName: 'CLAIM_AMOUNT_INVOICE_MISMATCH', status: 'WARNING', severity: 'MEDIUM', sourceDocumentType: 'REPAIR_INVOICE', targetDocumentType: 'CLAIM_FORM', detectedValue: '₹49,500.00', expectedValue: '₹42,000.00', description: 'Claimed amount (₹42,000.00) deviates from REPAIR_INVOICE total (₹49,500.00) by ₹7,500.00.' }
      ],
      evidence: [
        { id: 'e1', evidenceType: 'DOCUMENT_MISMATCH', severity: 'MEDIUM', sourceDocument: 'ACCIDENT_REPORT', detectedValue: '2026-08-14', expectedValue: '2026-08-12', contributionScore: 18, description: 'Date discrepancy detected between Accident Report and Claim Form.' },
        { id: 'e2', evidenceType: 'DOCUMENT_MISMATCH', severity: 'MEDIUM', sourceDocument: 'REPAIR_INVOICE', detectedValue: '₹49,500.00', expectedValue: '₹42,000.00', contributionScore: 15, description: 'Amount variance of ₹7,500.00 detected between claimed amount and repair invoice.' }
      ]
    },
    [c3]: {
      assessment: { overallRiskScore: 49.7, riskLevel: 'MEDIUM', recommendation: 'Standard Claim Officer Verification Required', shapSummaryJson: shapHigh },
      features: { supervisedProb: 0.48, anomalyScore: 66.5, claimAmountZscore: 6.52, claimFrequency90d: 2, documentMismatchCount: 0, duplicateIndicator: 0, garageRepeatCount: 1, incidentToClaimDelayDays: 8 },
      validations: [],
      evidence: [
        { id: 'e3', evidenceType: 'HIGH_AMOUNT_DEVIATION', severity: 'HIGH', sourceDocument: 'HISTORICAL_PROFILE', detectedValue: 'Z-Score 6.52', expectedValue: 'Within +/- 1.5 Z-Score', contributionScore: 16, description: 'Claim amount is a significant statistical outlier (6.52σ above baseline).' }
      ]
    },
    [c4]: {
      assessment: { overallRiskScore: 78.0, riskLevel: 'HIGH', recommendation: 'Enhanced Investigation Recommended', shapSummaryJson: shapHigh },
      features: { supervisedProb: 0.72, anomalyScore: 54.0, claimAmountZscore: -0.43, claimFrequency90d: 3, documentMismatchCount: 0, duplicateIndicator: 1, garageRepeatCount: 2, incidentToClaimDelayDays: 3 },
      validations: [
        { id: 'v5', ruleName: 'INVOICE_NUMBER_REUSE', status: 'FAILED', severity: 'CRITICAL', sourceDocumentType: 'REPAIR_INVOICE', targetDocumentType: 'PRIOR_CLAIM', detectedValue: 'INV-2026-891', expectedValue: 'Unique Invoice Number', description: 'Invoice number INV-2026-891 was already submitted on prior claim DEMO-1001.' }
      ],
      evidence: [
        { id: 'e4', evidenceType: 'DUPLICATE_INVOICE', severity: 'CRITICAL', sourceDocument: 'REPAIR_INVOICE', detectedValue: 'INV-2026-891', expectedValue: 'Not used on DEMO-1001', contributionScore: 28, description: 'Invoice reference INV-2026-891 collides with existing claim DEMO-1001.' }
      ]
    }
  };

  const reviews = [
    {
      id: 'demo-rev-1',
      claimId: c1,
      reviewerName: 'Senior Claim Reviewer (Demo)',
      reviewerRole: 'ROLE_CLAIM_OFFICER',
      decision: 'APPROVE',
      notes: 'Clean documentation and consistent repair invoice. Approved under STP threshold.',
      previousStatus: 'RISK_ASSESSED',
      newStatus: 'APPROVED',
      createdAt: nowIso
    }
  ];

  const users = [
    ...DEMO_PERSONAS.map((p) => ({
      id: p.id,
      email: p.email,
      fullName: p.fullName,
      role: p.role,
      phoneNumber: p.phoneNumber,
      isActive: true,
      isApproved: true,
      approvalStatus: 'APPROVED',
      createdAt: nowIso
    })),
    {
      id: 'demo-pending-1',
      email: 'alex.reviewer@demo.local',
      fullName: 'Alex Morgan (Applicant)',
      role: 'ROLE_CLAIM_OFFICER',
      phoneNumber: '+91-98200-01099',
      isActive: false,
      isApproved: false,
      approvalStatus: 'PENDING_APPROVAL',
      createdAt: nowIso
    }
  ];

  const auditLogs = [
    {
      id: uid('aud'),
      userEmail: activeUser.email,
      action: 'LOGIN',
      entityType: 'USER',
      entityId: activeUser.id,
      description: `Started 15-minute browser demo session as ${activeUser.label} (server untouched).`,
      createdAt: nowIso
    },
    {
      id: uid('aud'),
      userEmail: 'officer@demo.local',
      action: 'RISK_CALCULATED',
      entityType: 'CLAIM',
      entityId: c4,
      description: 'Risk evaluation completed for DEMO-4004. Score: 78.0 (HIGH) — Duplicate invoice INV-2026-891.',
      createdAt: nowIso
    },
    {
      id: uid('aud'),
      userEmail: 'officer@demo.local',
      action: 'DECISION_MADE',
      entityType: 'CLAIM_REVIEW',
      entityId: 'demo-rev-1',
      description: 'Claim DEMO-1001 approved under Straight-Through Processing.',
      createdAt: nowIso
    }
  ];

  return {
    expiresAt: Date.now() + DEMO_TTL_MS,
    activeUser: {
      userId: activeUser.id,
      email: activeUser.email,
      fullName: activeUser.fullName,
      role: activeUser.role,
      phoneNumber: activeUser.phoneNumber,
      isDemo: true
    },
    claims,
    policies,
    documents,
    extractedFields,
    riskByClaim,
    reviews,
    users,
    auditLogs
  };
}

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.expiresAt || Date.now() >= parsed.expiresAt) {
      clearDemoSession();
      return null;
    }
    return parsed;
  } catch {
    clearDemoSession();
    return null;
  }
}

function writeState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearDemoSession() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('dcare_demo_sandbox_v1');
  localStorage.removeItem('dcare_demo_sandbox_v2');
  for (const url of demoBlobUrls.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch (_) {}
  }
  demoBlobUrls.clear();
}

export function isDemoMode() {
  return readState() !== null;
}

export function getDemoRemainingMs() {
  const s = readState();
  if (!s) return 0;
  return Math.max(0, s.expiresAt - Date.now());
}

export function getDemoUser() {
  return readState()?.activeUser || null;
}

export function startDemoSession(personaKey) {
  const persona = DEMO_PERSONAS.find((p) => p.key === personaKey) || DEMO_PERSONAS[0];
  // Clear any real server JWT so demo never mixes with real server calls
  localStorage.removeItem('dcare_token');
  localStorage.removeItem('dcare_user');

  const existing = readState();
  if (existing) {
    // Preserve browser demo edits if switching demo roles within the 15-min window, refresh 15-min TTL
    existing.expiresAt = Date.now() + DEMO_TTL_MS;
    existing.activeUser = {
      userId: persona.id,
      email: persona.email,
      fullName: persona.fullName,
      role: persona.role,
      phoneNumber: persona.phoneNumber,
      isDemo: true
    };
    existing.auditLogs.unshift({
      id: uid('aud'),
      userEmail: persona.email,
      action: 'LOGIN',
      entityType: 'USER',
      entityId: persona.id,
      description: `Switched browser demo session to ${persona.label} (15-min timer refreshed).`,
      createdAt: new Date().toISOString()
    });
    writeState(existing);
    return existing.activeUser;
  }

  const fresh = buildInitialSeed(persona);
  writeState(fresh);
  return fresh.activeUser;
}

function requireState() {
  const s = readState();
  if (!s) {
    throw new Error('Demo session expired after 15 minutes. Please sign in again.');
  }
  return s;
}

function logDemoEvent(state, action, entityType, entityId, description) {
  state.auditLogs.unshift({
    id: uid('aud'),
    userEmail: state.activeUser.email,
    action,
    entityType,
    entityId,
    description,
    createdAt: new Date().toISOString()
  });
}

async function computeSha256(file) {
  try {
    const buf = await file.arrayBuffer();
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return `${Date.now().toString(16)}demo000000000000000000000000000000000000`;
  }
}

export const demoApi = {
  getCurrentUser: async () => requireState().activeUser,

  getPolicies: async () => {
    const s = requireState();
    if (s.activeUser.role === 'ROLE_CUSTOMER') {
      return s.policies.filter((p) => p.customerId === s.activeUser.userId);
    }
    return s.policies;
  },

  getClaims: async () => {
    const s = requireState();
    if (s.activeUser.role === 'ROLE_CUSTOMER') {
      return s.claims.filter((c) => c.customerId === s.activeUser.userId);
    }
    return s.claims;
  },

  getClaimById: async (id) => {
    const s = requireState();
    const claim = s.claims.find((c) => c.id === id);
    if (!claim) throw new Error('Claim not found.');
    if (s.activeUser.role === 'ROLE_CUSTOMER' && claim.customerId !== s.activeUser.userId) {
      throw new Error('Access denied to another policyholder claim.');
    }
    return claim;
  },

  createClaim: async (claimData) => {
    const s = requireState();
    const num = `DEMO-${Math.floor(5000 + Math.random() * 4999)}`;
    const claim = {
      id: uid('demo-clm'),
      claimNumber: num,
      policyNumber: String(claimData.policyNumber || '').trim().toUpperCase(),
      customerId: s.activeUser.userId,
      claimType: claimData.claimType || 'ACCIDENT',
      incidentDate: claimData.incidentDate,
      incidentLocation: claimData.incidentLocation,
      claimedAmount: Number(claimData.claimedAmount) || 0,
      approvedAmount: null,
      description: claimData.description || '',
      vehicleNumber: String(claimData.vehicleNumber || '').trim().toUpperCase(),
      garageName: claimData.garageName || '',
      invoiceNumber: claimData.invoiceNumber || '',
      status: 'SUBMITTED',
      priority: claimData.priority || 'NORMAL',
      riskScore: 0,
      riskLevel: 'LOW',
      createdAt: new Date().toISOString()
    };
    s.claims.unshift(claim);
    logDemoEvent(s, 'CLAIM_CREATED', 'CLAIM', claim.id, `Demo claim ${num} created in browser sandbox.`);
    writeState(s);
    return claim;
  },

  uploadDocument: async (claimId, documentType, file) => {
    const s = requireState();
    const claim = s.claims.find((c) => c.id === claimId);
    if (!claim) throw new Error('Claim not found.');
    const sha256 = await computeSha256(file);
    const docId = uid('demo-doc');
    const blobUrl = URL.createObjectURL(file);
    demoBlobUrls.set(docId, blobUrl);

    const doc = {
      id: docId,
      claimId,
      documentType,
      originalFilename: file.name,
      fileSize: file.size,
      fileHashSha256: sha256,
      ocrStatus: 'COMPLETED',
      createdAt: new Date().toISOString()
    };
    s.documents.push(doc);

    // Extract simulated structured fields from claim context
    s.extractedFields.push(
      { id: uid('demo-f'), claimId, documentId: docId, fieldName: 'policy_number', normalizedValue: claim.policyNumber, confidenceScore: 0.96, provenance: 'OCR', isVerified: false },
      { id: uid('demo-f'), claimId, documentId: docId, fieldName: 'vehicle_number', normalizedValue: claim.vehicleNumber, confidenceScore: 0.95, provenance: 'OCR', isVerified: false },
      { id: uid('demo-f'), claimId, documentId: docId, fieldName: 'incident_date', normalizedValue: claim.incidentDate, confidenceScore: 0.94, provenance: 'OCR', isVerified: false }
    );
    if (documentType === 'REPAIR_INVOICE' || documentType === 'REPAIR_ESTIMATE') {
      s.extractedFields.push({
        id: uid('demo-f'),
        claimId,
        documentId: docId,
        fieldName: 'invoice_amount',
        normalizedValue: String(claim.claimedAmount),
        confidenceScore: 0.97,
        provenance: 'OCR',
        isVerified: false
      });
    }

    logDemoEvent(s, 'DOCUMENT_UPLOADED', 'CLAIM_DOCUMENT', docId, `Uploaded ${file.name} (${documentType}) in browser demo.`);
    writeState(s);
    return doc;
  },

  getDocumentsForClaim: async (claimId) => {
    const s = requireState();
    return s.documents.filter((d) => d.claimId === claimId);
  },

  getExtractedFields: async (claimId) => {
    const s = requireState();
    return s.extractedFields.filter((f) => f.claimId === claimId);
  },

  openDocument: async (docId) => {
    const url = demoBlobUrls.get(docId);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    const s = requireState();
    const doc = s.documents.find((d) => d.id === docId);
    const previewHtml = `<!doctype html><html><body style="font-family:Inter,sans-serif;padding:32px;color:#09090b;">
      <h2>Demo Document Preview</h2>
      <p><b>Filename:</b> ${doc?.originalFilename || 'document.pdf'}</p>
      <p><b>Type:</b> ${doc?.documentType || 'DOCUMENT'}</p>
      <p><b>SHA-256:</b> <code>${doc?.fileHashSha256 || 'N/A'}</code></p>
      <p style="color:#71717a;">This is a pre-seeded browser sandbox document. Upload any real PDF or image to preview it directly, or sign in with an actual server account for full server-side OCR.</p>
    </body></html>`;
    const blob = new Blob([previewHtml], { type: 'text/html' });
    const tmp = URL.createObjectURL(blob);
    window.open(tmp, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(tmp), 60000);
  },

  correctField: async (claimId, fieldName, correctedValue, _note, fieldId) => {
    const s = requireState();
    if (s.activeUser.role === 'ROLE_CUSTOMER') {
      throw new Error('Only staff reviewers can modify extracted fields.');
    }
    let f = s.extractedFields.find((x) => (fieldId ? x.id === fieldId : x.claimId === claimId && x.fieldName === fieldName));
    if (!f) {
      f = { id: uid('demo-f'), claimId, fieldName, normalizedValue: correctedValue, confidenceScore: 1.0, provenance: 'MANUAL_CORRECTION', isVerified: true };
      s.extractedFields.push(f);
    } else {
      f.normalizedValue = correctedValue.trim();
      f.provenance = 'MANUAL_CORRECTION';
      f.isVerified = true;
    }
    logDemoEvent(s, 'FIELD_CORRECTED', 'EXTRACTED_FIELD', f.id, `Field '${fieldName}' updated to '${correctedValue}' in browser demo.`);
    writeState(s);
    return f;
  },

  evaluateClaimRisk: async (claimId) => {
    const s = requireState();
    if (s.activeUser.role === 'ROLE_CUSTOMER') {
      throw new Error('Only staff reviewers can run risk evaluation.');
    }
    const claim = s.claims.find((c) => c.id === claimId);
    if (!claim) throw new Error('Claim not found.');

    // Evaluate invoice reuse & duplicate hash inside browser sandbox
    const claimDocs = s.documents.filter((d) => d.claimId === claimId);
    const otherDocs = s.documents.filter((d) => d.claimId !== claimId);
    const dupHash = claimDocs.some((d) => otherDocs.some((o) => o.fileHashSha256 === d.fileHashSha256));
    const reusedInv = claim.invoiceNumber
      ? s.claims.some((c) => c.id !== claimId && c.invoiceNumber?.toUpperCase() === claim.invoiceNumber.toUpperCase())
      : false;

    const fields = s.extractedFields.filter((f) => f.claimId === claimId);
    let mismatches = 0;
    const validations = [];
    const evidence = [];

    const dateField = fields.find((f) => f.fieldName === 'incident_date');
    if (dateField && dateField.normalizedValue !== claim.incidentDate) {
      mismatches++;
      validations.push({ id: uid('v'), ruleName: 'DOCUMENT_DATE_MISMATCH', status: 'WARNING', severity: 'MEDIUM', sourceDocumentType: 'DOCUMENT', targetDocumentType: 'CLAIM_FORM', detectedValue: dateField.normalizedValue, expectedValue: claim.incidentDate, description: `Incident date (${dateField.normalizedValue}) differs from Claim (${claim.incidentDate}).` });
      evidence.push({ id: uid('e'), evidenceType: 'DOCUMENT_MISMATCH', severity: 'MEDIUM', sourceDocument: 'DOCUMENT', detectedValue: dateField.normalizedValue, expectedValue: claim.incidentDate, contributionScore: 18, description: 'Incident date mismatch detected.' });
    } else if (dateField) {
      validations.push({ id: uid('v'), ruleName: 'DOCUMENT_DATE_MISMATCH', status: 'PASSED', severity: 'LOW', sourceDocumentType: 'ALL', targetDocumentType: 'CLAIM_FORM', detectedValue: claim.incidentDate, expectedValue: claim.incidentDate, description: 'Incident dates align across documents.' });
    }

    const amtField = fields.find((f) => f.fieldName === 'invoice_amount');
    if (amtField && Math.abs(Number(amtField.normalizedValue) - Number(claim.claimedAmount)) > 100) {
      mismatches++;
      const detFmt = formatCurrency(amtField.normalizedValue);
      const expFmt = formatCurrency(claim.claimedAmount);
      const diffFmt = formatCurrency(Math.abs(Number(amtField.normalizedValue) - Number(claim.claimedAmount)));
      validations.push({ id: uid('v'), ruleName: 'CLAIM_AMOUNT_INVOICE_MISMATCH', status: 'WARNING', severity: 'MEDIUM', sourceDocumentType: 'REPAIR_INVOICE', targetDocumentType: 'CLAIM_FORM', detectedValue: detFmt, expectedValue: expFmt, description: `Claimed amount (${expFmt}) deviates from Repair Invoice total (${detFmt}) by ${diffFmt}.` });
      evidence.push({ id: uid('e'), evidenceType: 'DOCUMENT_MISMATCH', severity: 'MEDIUM', sourceDocument: 'REPAIR_INVOICE', detectedValue: detFmt, expectedValue: expFmt, contributionScore: 15, description: `Amount variance of ${diffFmt} detected between claim and repair invoice.` });
    }

    if (reusedInv) {
      validations.push({ id: uid('v'), ruleName: 'INVOICE_NUMBER_REUSE', status: 'FAILED', severity: 'CRITICAL', sourceDocumentType: 'REPAIR_INVOICE', targetDocumentType: 'PRIOR_CLAIM', detectedValue: claim.invoiceNumber, expectedValue: 'Unique Invoice', description: `Invoice ${claim.invoiceNumber} was already used on another claim.` });
      evidence.push({ id: uid('e'), evidenceType: 'DUPLICATE_INVOICE', severity: 'CRITICAL', sourceDocument: 'REPAIR_INVOICE', detectedValue: claim.invoiceNumber, expectedValue: 'Unique Invoice', contributionScore: 28, description: `Duplicate invoice reference ${claim.invoiceNumber}.` });
    }
    if (dupHash) {
      validations.push({ id: uid('v'), ruleName: 'CROSS_CLAIM_DUPLICATE_DOCUMENT', status: 'FAILED', severity: 'CRITICAL', sourceDocumentType: 'DOCUMENT', targetDocumentType: 'PRIOR_CLAIM', detectedValue: 'SHA-256 MATCH', expectedValue: 'Unique File', description: 'Identical file hash already exists on another claim.' });
      evidence.push({ id: uid('e'), evidenceType: 'DUPLICATE_DOCUMENT', severity: 'CRITICAL', sourceDocument: 'DOCUMENT', detectedValue: 'SHA-256 MATCH', expectedValue: 'Unique File', contributionScore: 30, description: 'Exact duplicate document uploaded across claims.' });
    }

    const zscore = Number(((Number(claim.claimedAmount) - 25000) / 15000).toFixed(2));
    let score = 15 + mismatches * 20 + Math.max(0, zscore) * 5;
    if (dupHash || reusedInv) score = Math.max(score, 78);
    else if (mismatches >= 2) score = Math.max(score, 62);
    score = Number(Math.min(98, Math.max(8, score)).toFixed(1));

    const riskLevel = score < 30 ? 'LOW' : score < 60 ? 'MEDIUM' : score < 80 ? 'HIGH' : 'CRITICAL';
    const recommendation =
      riskLevel === 'LOW'
        ? 'Eligible for Straight-Through Processing (STP)'
        : riskLevel === 'MEDIUM'
        ? 'Standard Claim Officer Verification Required'
        : 'Enhanced Investigation Recommended';

    claim.riskScore = score;
    claim.riskLevel = riskLevel;
    claim.status = score >= 60 ? 'ENHANCED_REVIEW' : 'RISK_ASSESSED';

    const existing = s.riskByClaim[claimId];
    const assessment = {
      overallRiskScore: score,
      riskLevel,
      recommendation,
      shapSummaryJson: existing?.assessment?.shapSummaryJson || s.riskByClaim['demo-clm-2'].assessment.shapSummaryJson
    };
    const features = {
      supervisedProb: Number(Math.min(0.95, score / 110).toFixed(2)),
      anomalyScore: Number(Math.min(95, 20 + Math.abs(zscore) * 10).toFixed(1)),
      claimAmountZscore: zscore,
      claimFrequency90d: s.claims.length - 1,
      documentMismatchCount: mismatches,
      duplicateIndicator: dupHash || reusedInv ? 1 : 0,
      garageRepeatCount: 0,
      incidentToClaimDelayDays: 2
    };

    s.riskByClaim[claimId] = { assessment, features, validations, evidence };
    logDemoEvent(s, 'RISK_CALCULATED', 'CLAIM', claimId, `Demo risk score: ${score}/100 (${riskLevel}).`);
    writeState(s);

    return { claim, assessment, validations, evidence, features };
  },

  getRiskDetails: async (claimId) => {
    const s = requireState();
    const claim = s.claims.find((c) => c.id === claimId) || null;
    const detail = s.riskByClaim[claimId] || { assessment: null, validations: [], evidence: [], features: null };
    return { claim, ...detail };
  },

  submitReview: async (claimId, decision, notes) => {
    const s = requireState();
    if (s.activeUser.role === 'ROLE_CUSTOMER') {
      throw new Error('Only staff reviewers can record decisions.');
    }
    const claim = s.claims.find((c) => c.id === claimId);
    if (!claim) throw new Error('Claim not found.');

    const prev = claim.status;
    if (decision === 'APPROVE') {
      claim.status = 'APPROVED';
      claim.approvedAmount = claim.claimedAmount;
    } else if (decision === 'REJECT') {
      claim.status = 'REJECTED';
    } else if (decision === 'REQUEST_INFORMATION') {
      claim.status = 'VALIDATION_REQUIRED';
    } else if (decision === 'SEND_TO_INVESTIGATION') {
      claim.status = 'INVESTIGATION';
    }

    const rev = {
      id: uid('demo-rev'),
      claimId,
      reviewerName: s.activeUser.fullName,
      reviewerRole: s.activeUser.role,
      decision,
      notes,
      previousStatus: prev,
      newStatus: claim.status,
      createdAt: new Date().toISOString()
    };
    s.reviews.unshift(rev);
    logDemoEvent(s, 'DECISION_MADE', 'CLAIM_REVIEW', rev.id, `Claim ${claim.claimNumber} -> ${decision}.`);
    writeState(s);
    return rev;
  },

  getReviews: async (claimId) => {
    const s = requireState();
    return s.reviews.filter((r) => r.claimId === claimId);
  },

  getAnalytics: async () => {
    const s = requireState();
    const all = s.claims;
    const totalVolume = all.reduce((acc, c) => acc + Number(c.claimedAmount || 0), 0);
    const avgRisk = all.length ? all.reduce((acc, c) => acc + Number(c.riskScore || 0), 0) / all.length : 0;
    const statusDistribution = {};
    const riskLevelDistribution = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    for (const c of all) {
      statusDistribution[c.status] = (statusDistribution[c.status] || 0) + 1;
      riskLevelDistribution[c.riskLevel] = (riskLevelDistribution[c.riskLevel] || 0) + 1;
    }
    return {
      totalClaims: all.length,
      totalClaimedVolume: totalVolume,
      averageRiskScore: Number(avgRisk.toFixed(1)),
      statusDistribution,
      riskLevelDistribution,
      modelMetrics: VERIFIED_METRICS
    };
  },

  getAuditLogs: async () => {
    const s = requireState();
    if (s.activeUser.role !== 'ROLE_ADMIN') throw new Error('Admin access required.');
    return s.auditLogs;
  },

  getUsers: async () => {
    const s = requireState();
    if (s.activeUser.role !== 'ROLE_ADMIN') throw new Error('Admin access required.');
    return s.users;
  },

  getPendingApprovals: async () => {
    const s = requireState();
    if (s.activeUser.role !== 'ROLE_ADMIN') throw new Error('Admin access required.');
    return s.users.filter((u) => u.approvalStatus === 'PENDING_APPROVAL');
  },

  approveUser: async (userId) => {
    const s = requireState();
    if (s.activeUser.role !== 'ROLE_ADMIN') throw new Error('Admin access required.');
    const u = s.users.find((x) => x.id === userId);
    if (!u) throw new Error('User not found.');
    u.isApproved = true;
    u.isActive = true;
    u.approvalStatus = 'APPROVED';
    logDemoEvent(s, 'STAFF_APPROVED', 'USER', userId, `Approved staff user ${u.fullName}.`);
    writeState(s);
    return u;
  },

  rejectUser: async (userId) => {
    const s = requireState();
    const u = s.users.find((x) => x.id === userId);
    if (!u) throw new Error('User not found.');
    u.isApproved = false;
    u.isActive = false;
    u.approvalStatus = 'REJECTED';
    logDemoEvent(s, 'STAFF_REJECTED', 'USER', userId, `Rejected demo staff user ${u.fullName}.`);
    writeState(s);
    return u;
  },

  toggleUserStatus: async (userId) => {
    const s = requireState();
    const u = s.users.find((x) => x.id === userId);
    if (!u) throw new Error('User not found.');
    u.isActive = !u.isActive;
    logDemoEvent(s, 'USER_STATUS_TOGGLED', 'USER', userId, `Toggled active status for ${u.email}.`);
    writeState(s);
    return { id: u.id, isActive: u.isActive };
  }
};
