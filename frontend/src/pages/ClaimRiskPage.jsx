import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RiskGauge } from '../components/RiskGauge';
import { ConsistencyMatrix } from '../components/ConsistencyMatrix';
import { ShapVisualizer } from '../components/ShapVisualizer';
import { EvidencePanel } from '../components/EvidencePanel';
import { ClaimStepper } from '../components/ClaimStepper';
import { CustomSelect } from '../components/CustomSelect';
import { SkeletonRiskHub, AiProcessingOverlay } from '../components/LoadingStates';

const DECISION_OPTIONS = [
  { value: 'APPROVE', label: 'Approve Claim', dot: '#16A34A' },
  { value: 'REQUEST_INFORMATION', label: 'Request More Information', dot: '#CA8A04' },
  { value: 'SEND_TO_INVESTIGATION', label: 'Send to Investigation (SIU)', dot: '#EA580C' },
  { value: 'REJECT', label: 'Reject Claim', dot: '#E11D48' }
];
import { Sparkles, FileCheck2, ArrowLeft } from 'lucide-react';

export const ClaimRiskPage = () => {
  const { id } = useParams();
  const { canReview } = useAuth();
  const toast = useToast();

  const [claim, setClaim] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [decision, setDecision] = useState('APPROVE');
  const [notes, setNotes] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    loadRiskData();
  }, [id]);

  const loadRiskData = async () => {
    setLoading(true);
    try {
      const data = await api.getRiskDetails(id);
      setClaim(data.claim);
      setRiskData(data);
    } finally {
      setLoading(false);
    }
  };

  const handleReevaluate = async () => {
    setEvaluating(true);
    try {
      const res = await api.evaluateClaimRisk(id);
      setClaim(res.claim);
      setRiskData(res);
      toast.success(`Risk score: ${res.assessment?.overallRiskScore}/100 (${res.assessment?.riskLevel})`);
    } catch (err) {
      toast.error(err.message || 'Risk evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!notes.trim()) return;
    setSubmittingReview(true);
    try {
      await api.submitReview(id, decision, notes);
      setReviewModalOpen(false);
      setNotes('');
      await loadRiskData();
      toast.success('Decision saved.');
    } catch (err) {
      toast.error(err.message || 'Could not save decision.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <SkeletonRiskHub />;

  const assessment = riskData?.assessment;
  const validations = riskData?.validations || [];
  const evidence = riskData?.evidence || [];
  const features = riskData?.features || {};

  let shapSummary = null;
  if (assessment?.shapSummaryJson) {
    try {
      shapSummary = JSON.parse(assessment.shapSummaryJson);
    } catch (_) {}
  }

  const signalCards = [
    { label: 'ML Fraud Prob', value: `${(Number(features.supervisedProb || 0) * 100).toFixed(1)}%` },
    { label: 'Anomaly Score', value: `${Number(features.anomalyScore || 0).toFixed(1)} / 100` },
    { label: 'Amount Z-Score', value: `${Number(features.claimAmountZscore || 0).toFixed(2)} σ` },
    { label: '90-Day Claims', value: `${features.claimFrequency90d || 0}` },
    { label: 'Doc Mismatches', value: `${features.documentMismatchCount || 0}` },
    { label: 'Duplicate File', value: features.duplicateIndicator > 0 ? 'Detected' : 'None' },
    { label: 'Garage Repeats', value: `${features.garageRepeatCount || 0}` },
    { label: 'Filing Delay', value: `${features.incidentToClaimDelayDays || 1}d` }
  ];

  return (
    <div className="page-wrapper">
      <AiProcessingOverlay visible={evaluating} title="Recalculating Fraud Risk & SHAP" />

      <header className="yrp-header">
        <div>
          <div className="flex items-center gap-2.5">
            <Link to={`/claims/${id}`} className="p-1.5 rounded-lg border transition" style={{ borderColor: 'var(--border-card)', color: 'var(--text-secondary)' }} title="Back to Claim">
              <ArrowLeft size={15} />
            </Link>
            <h1 className="yrp-header__title">Risk &amp; Decision — {claim?.claimNumber || ''}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canReview && (
            <button onClick={handleReevaluate} disabled={evaluating} className="dcare-btn-secondary">
              <Sparkles size={14} className={evaluating ? 'animate-spin' : ''} />
              <span>{evaluating ? 'Checking…' : 'Recalculate'}</span>
            </button>
          )}
          {canReview && (
            <button onClick={() => setReviewModalOpen(true)} className="dcare-btn-primary">
              <FileCheck2 size={14} />
              <span>Record Decision</span>
            </button>
          )}
        </div>
      </header>

      <ClaimStepper claimId={id} activeStep="risk" riskScore={assessment?.overallRiskScore || claim?.riskScore} />

      {/* Gauge + 8 Clean Signal Tiles */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <RiskGauge
            score={assessment?.overallRiskScore || claim?.riskScore || 0}
            level={assessment?.riskLevel || claim?.riskLevel || 'LOW'}
            recommendation={assessment?.recommendation}
          />
        </div>

        <div className="lg:col-span-2 dcare-card flex flex-col justify-between">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Key Risk Signals
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {signalCards.map((s) => (
              <div
                key={s.label}
                className="p-3 rounded-lg border"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
                <div className="text-[15px] font-bold tabular-nums mt-1" style={{ color: 'var(--text-primary)' }}>
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConsistencyMatrix validations={validations} />
      <EvidencePanel evidence={evidence} />
      <ShapVisualizer shapSummary={shapSummary} />

      {/* Decision Modal */}
      {reviewModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card p-6">
            <h3 className="font-heading font-bold text-[17px] mb-1">Record Decision</h3>
            <p className="text-[12.5px] mb-4" style={{ color: 'var(--text-muted)' }}>
              Claim {claim?.claimNumber} &bull; Risk {assessment?.overallRiskScore || claim?.riskScore || 0}/100
            </p>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Decision *</label>
                <CustomSelect value={decision} onChange={setDecision} options={DECISION_OPTIONS} />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Notes *</label>
                <textarea
                  required
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Write your findings and reason for this decision..."
                  className="dcare-input resize-none"
                />
              </div>
              <div className="pt-3 border-t flex justify-end gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <button type="button" onClick={() => setReviewModalOpen(false)} className="dcare-btn-secondary">Cancel</button>
                <button type="submit" disabled={submittingReview} className="dcare-btn-primary">
                  {submittingReview ? 'Saving…' : 'Save Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
