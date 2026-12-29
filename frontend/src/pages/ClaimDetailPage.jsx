import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { ClaimStepper } from '../components/ClaimStepper';
import { SkeletonRiskHub, AiProcessingOverlay } from '../components/LoadingStates';
import { formatDate, formatDateTime, formatCurrency, formatEnumLabel } from '../utils/dateFormat';
import { Sparkles, ArrowLeft, Upload } from 'lucide-react';

export const ClaimDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canReview } = useAuth();
  const toast = useToast();

  const [claim, setClaim] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    loadClaimDetails();
  }, [id]);

  const loadClaimDetails = async () => {
    setLoading(true);
    try {
      const [claimData, docsData, revsData] = await Promise.all([
        api.getClaimById(id),
        api.getDocumentsForClaim(id).catch(() => []),
        api.getReviews(id).catch(() => [])
      ]);
      setClaim(claimData);
      setDocuments(docsData || []);
      setReviews(revsData || []);
    } finally {
      setLoading(false);
    }
  };

  const handleRunEvaluation = async () => {
    setEvaluating(true);
    try {
      const res = await api.evaluateClaimRisk(id);
      await loadClaimDetails();
      toast.success(`Risk score updated: ${res.assessment?.overallRiskScore}/100 (${res.assessment?.riskLevel})`);
      navigate(`/claims/${id}/risk`);
    } catch (err) {
      toast.error(err.message || 'Risk check failed.');
    } finally {
      setEvaluating(false);
    }
  };

  if (loading) return <SkeletonRiskHub />;
  if (!claim) {
    return (
      <div className="page-wrapper">
        <div className="yrp-empty">
          <strong>Claim not found</strong>
          <Link to="/claims" className="dcare-btn-secondary mt-2">Back to Claims</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <AiProcessingOverlay visible={evaluating} title="Checking Documents & Scoring Risk" />

      <header className="yrp-header">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link to="/claims" className="p-1.5 rounded-lg border transition" style={{ borderColor: 'var(--border-card)', color: 'var(--text-secondary)' }} title="Back to Claims">
              <ArrowLeft size={15} />
            </Link>
            <h1 className="yrp-header__title">{claim.claimNumber}</h1>
            <StatusBadge status={claim.status} />
            {canReview && <StatusBadge status={claim.riskLevel} type="risk" />}
          </div>
          <p className="yrp-header__sub pl-9">
            Policy {claim.policyNumber} &bull; Filed {formatDate(claim.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to={`/claims/${id}/documents`} className="dcare-btn-secondary">
            <Upload size={14} />
            <span>Documents ({documents.length})</span>
          </Link>

          {canReview && (
            <button onClick={handleRunEvaluation} disabled={evaluating} className="dcare-btn-primary">
              <Sparkles size={14} className={evaluating ? 'animate-spin' : ''} />
              <span>{evaluating ? 'Checking…' : 'Check Risk'}</span>
            </button>
          )}
        </div>
      </header>

      <ClaimStepper claimId={id} activeStep="overview" docCount={documents.length} riskScore={claim.riskScore} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="dcare-card space-y-2.5">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Incident
          </h3>
          <div className="space-y-2 text-[13px]">
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Type</span><span className="font-medium">{formatEnumLabel(claim.claimType)}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Date</span><span className="tabular-nums font-medium">{formatDate(claim.incidentDate)}</span></div>
            <div className="flex justify-between gap-3"><span style={{ color: 'var(--text-muted)' }}>Location</span><span className="font-medium text-right truncate">{claim.incidentLocation}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Priority</span><span className="font-medium">{formatEnumLabel(claim.priority)}</span></div>
          </div>
        </div>

        <div className="dcare-card space-y-2.5">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Financials
          </h3>
          <div className="space-y-2 text-[13px]">
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Claimed</span><span className="font-bold tabular-nums">{formatCurrency(claim.claimedAmount)}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Approved</span><span className="font-semibold tabular-nums" style={{ color: 'var(--success-text)' }}>{claim.approvedAmount ? formatCurrency(claim.approvedAmount) : 'Pending'}</span></div>
            <div className="flex justify-between gap-3"><span style={{ color: 'var(--text-muted)' }}>Garage</span><span className="font-medium text-right truncate">{claim.garageName || '—'}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Invoice</span><span className="font-mono text-[12.5px]">{claim.invoiceNumber || '—'}</span></div>
          </div>
        </div>

        <div className="dcare-card space-y-2.5">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            {canReview ? 'Vehicle & Score' : 'Vehicle & Policy'}
          </h3>
          <div className="space-y-2 text-[13px]">
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Vehicle Plate</span><span className="font-mono font-semibold">{claim.vehicleNumber}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Policy</span><span className="font-mono">{claim.policyNumber}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Documents</span><span className="tabular-nums font-medium">{documents.length}</span></div>
            {canReview && (
              <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Risk Score</span><span className="font-bold tabular-nums" style={{ color: 'var(--accent-text)' }}>{Number(claim.riskScore || 0).toFixed(1)} / 100</span></div>
            )}
          </div>
        </div>
      </div>

      {claim.description && (
        <div className="dcare-card space-y-1.5">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Incident Summary
          </h3>
          <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {claim.description}
          </p>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="dcare-card p-0 overflow-hidden">
          <div className="px-5 py-3.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <h3 className="font-heading font-semibold text-[15px]">Review History</h3>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {reviews.map((r, idx) => (
              <div key={r.id || idx} className="px-5 py-3.5 space-y-1.5 text-[13px]">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{r.reviewerName}</span>
                    <span className="badge badge-info">{formatEnumLabel(r.decision)}</span>
                  </div>
                  <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatDateTime(r.createdAt)}
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)' }}>{r.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
