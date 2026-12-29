import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Link, useNavigate } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { CustomSelect } from '../components/CustomSelect';
import { SkeletonTable } from '../components/LoadingStates';

const DECISION_OPTIONS = [
  { value: 'APPROVE', label: 'Approve Claim', dot: '#16A34A' },
  { value: 'REQUEST_INFORMATION', label: 'Request More Information', dot: '#CA8A04' },
  { value: 'SEND_TO_INVESTIGATION', label: 'Send to Investigation (SIU)', dot: '#EA580C' },
  { value: 'REJECT', label: 'Reject Claim', dot: '#E11D48' }
];
import { useToast } from '../context/ToastContext';
import { formatDate, formatCurrency } from '../utils/dateFormat';
import { RefreshCw } from 'lucide-react';

export const InvestigationsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [decision, setDecision] = useState('SEND_TO_INVESTIGATION');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadClaims();
  }, []);

  const loadClaims = async () => {
    setLoading(true);
    try {
      const data = await api.getClaims();
      const triage = (data || []).filter(
        (c) =>
          c.riskLevel === 'HIGH' ||
          c.riskLevel === 'CRITICAL' ||
          c.riskLevel === 'MEDIUM' ||
          c.status === 'ENHANCED_REVIEW' ||
          c.status === 'INVESTIGATION' ||
          c.status === 'VALIDATION_REQUIRED'
      );
      setClaims(triage);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedClaim || !notes.trim()) return;
    setSubmitting(true);
    try {
      await api.submitReview(selectedClaim.id, decision, notes);
      setSelectedClaim(null);
      setNotes('');
      await loadClaims();
      toast.success('Review decision saved.');
    } catch (err) {
      toast.error(err.message || 'Review failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const highCount = claims.filter((c) => c.riskLevel === 'HIGH' || c.riskLevel === 'CRITICAL').length;
  const activeSiu = claims.filter((c) => c.status === 'INVESTIGATION').length;
  const flaggedValue = claims.reduce((sum, c) => sum + (Number(c.claimedAmount) || 0), 0);

  return (
    <div className="page-wrapper">
      <header className="yrp-header">
        <div>
          <h1 className="yrp-header__title">Investigations</h1>
          <p className="yrp-header__sub">Flagged and medium-to-high risk claims requiring human review.</p>
        </div>
        <button type="button" onClick={loadClaims} className="dcare-btn-secondary">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </header>

      <section className="yrp-kpis">
        <div className="yrp-kpi">
          <span className="yrp-kpi__label">In Queue</span>
          <strong className="yrp-kpi__value">{claims.length}</strong>
        </div>
        <div className="yrp-kpi">
          <span className="yrp-kpi__label">High / Critical</span>
          <strong className="yrp-kpi__value" style={{ color: 'var(--danger-text)' }}>{highCount}</strong>
        </div>
        <div className="yrp-kpi">
          <span className="yrp-kpi__label">Active SIU Cases</span>
          <strong className="yrp-kpi__value" style={{ color: 'var(--warning-text)' }}>{activeSiu}</strong>
        </div>
        <div className="yrp-kpi yrp-kpi--accent">
          <span className="yrp-kpi__label">Flagged Value</span>
          <strong className="yrp-kpi__value">{formatCurrency(flaggedValue)}</strong>
        </div>
      </section>

      <div className="dcare-card p-0 overflow-hidden">
        {loading ? (
          <SkeletonTable rows={5} />
        ) : claims.length === 0 ? (
          <div className="p-6">
            <div className="yrp-empty text-[13px]">
              <strong style={{ color: 'var(--text-primary)' }}>Queue is clear</strong>
              <span>No flagged claims currently need investigation.</span>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="dcare-table">
              <thead>
                <tr>
                  <th>Claim</th>
                  <th>Incident Date</th>
                  <th>Policy / Vehicle</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="text-right">Risk Score</th>
                  <th>Risk</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c.id} onClick={() => navigate(`/claims/${c.id}/risk`)} className="cursor-pointer">
                    <td className="font-semibold" style={{ color: 'var(--accent-text)' }}>{c.claimNumber}</td>
                    <td className="tabular-nums whitespace-nowrap">{formatDate(c.incidentDate)}</td>
                    <td>
                      <div className="font-medium">{c.policyNumber}</div>
                      <div className="text-[11.5px] font-mono" style={{ color: 'var(--text-muted)' }}>{c.vehicleNumber}</div>
                    </td>
                    <td className="text-right font-semibold tabular-nums whitespace-nowrap">{formatCurrency(c.claimedAmount)}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td className="text-right font-bold tabular-nums">{Number(c.riskScore || 0).toFixed(1)}</td>
                    <td><StatusBadge status={c.riskLevel} type="risk" /></td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <Link to={`/claims/${c.id}/risk`} className="dcare-btn-secondary py-1 px-2.5 text-[12px]">Inspect</Link>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClaim(c);
                            setDecision('APPROVE');
                          }}
                          className="dcare-btn-primary py-1 px-2.5 text-[12px]"
                        >
                          Decide
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedClaim && (
        <div className="modal-overlay">
          <div className="modal-card p-6">
            <h3 className="font-heading font-bold text-[17px] mb-1">Decision — {selectedClaim.claimNumber}</h3>
            <p className="text-[12.5px] mb-4" style={{ color: 'var(--text-muted)' }}>
              Policy {selectedClaim.policyNumber} &bull; Risk {Number(selectedClaim.riskScore || 0).toFixed(1)} / 100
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
                  placeholder="Write investigation findings..."
                  className="dcare-input resize-none"
                />
              </div>
              <div className="pt-3 border-t flex justify-end gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <button type="button" onClick={() => setSelectedClaim(null)} className="dcare-btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="dcare-btn-primary">
                  {submitting ? 'Saving…' : 'Save Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
