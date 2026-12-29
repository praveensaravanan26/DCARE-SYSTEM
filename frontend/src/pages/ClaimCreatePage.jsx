import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { DateInput } from '../components/DateInput';
import { CustomSelect } from '../components/CustomSelect';
import { todayIstIso } from '../utils/dateFormat';
import { ArrowRight, AlertCircle } from 'lucide-react';

const CLAIM_TYPE_OPTIONS = [
  { value: 'ACCIDENT', label: 'Road Accident / Collision' },
  { value: 'THEFT', label: 'Theft' },
  { value: 'THIRD_PARTY', label: 'Third Party Liability' },
  { value: 'WINDSHIELD', label: 'Windshield / Glass' },
  { value: 'NATURAL_DISASTER', label: 'Flood / Fire / Disaster' }
];

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low', dot: '#16A34A' },
  { value: 'NORMAL', label: 'Normal', dot: '#2563EB' },
  { value: 'HIGH', label: 'High', dot: '#EA580C' },
  { value: 'URGENT', label: 'Urgent', dot: '#E11D48' }
];

export const ClaimCreatePage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [formData, setFormData] = useState({
    policyNumber: '',
    claimType: 'ACCIDENT',
    incidentDate: todayIstIso(),
    incidentLocation: '',
    claimedAmount: '',
    vehicleNumber: '',
    garageName: '',
    invoiceNumber: '',
    priority: 'NORMAL',
    description: ''
  });

  useEffect(() => {
    api.getPolicies()
      .then((policies) => {
        if (policies && policies.length > 0) {
          setFormData((prev) => ({
            ...prev,
            policyNumber: prev.policyNumber || policies[0].policyNumber || '',
            vehicleNumber: prev.vehicleNumber || policies[0].vehicleNumber || ''
          }));
        }
      })
      .catch(() => {});
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.policyNumber || !formData.vehicleNumber || !formData.claimedAmount || !formData.incidentLocation || !formData.incidentDate) {
      setError('Please complete all required fields.');
      return;
    }

    setLoading(true);
    try {
      const created = await api.createClaim({
        ...formData,
        claimedAmount: parseFloat(formData.claimedAmount)
      });
      toast.success(`Claim ${created.claimNumber} created. Now upload supporting documents.`);
      navigate(`/claims/${created.id}/documents`);
    } catch (err) {
      const msg = err.message || 'Could not create claim.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper max-w-3xl">
      <header className="yrp-header">
        <div>
          <h1 className="yrp-header__title">New Claim</h1>
          <p className="yrp-header__sub">Step 1 of 3 — Enter incident details, then upload repair invoices and reports.</p>
        </div>
      </header>

      {error && (
        <div className="px-4 py-3 rounded-xl border text-[13px] flex items-center gap-2"
             style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'var(--danger-text)', color: 'var(--danger-text)' }}>
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="dcare-card space-y-5">
        <div className="text-[13.5px] font-semibold pb-2 border-b" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}>
          Policy &amp; Incident
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Policy Number *
            </label>
            <input
              type="text"
              required
              value={formData.policyNumber}
              onChange={(e) => setFormData({ ...formData, policyNumber: e.target.value })}
              placeholder="POL-99281"
              className="dcare-input font-mono"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Vehicle Number *
            </label>
            <input
              type="text"
              required
              value={formData.vehicleNumber}
              onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
              placeholder="MH-02-CB-4091"
              className="dcare-input font-mono"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Claim Type *
            </label>
            <CustomSelect
              value={formData.claimType}
              onChange={(val) => setFormData({ ...formData, claimType: val })}
              options={CLAIM_TYPE_OPTIONS}
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Priority
            </label>
            <CustomSelect
              value={formData.priority}
              onChange={(val) => setFormData({ ...formData, priority: val })}
              options={PRIORITY_OPTIONS}
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Incident Date (DD-MM-YYYY) *
            </label>
            <DateInput
              required
              value={formData.incidentDate}
              onChange={(iso) => setFormData({ ...formData, incidentDate: iso })}
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Claimed Amount (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={formData.claimedAmount}
              onChange={(e) => setFormData({ ...formData, claimedAmount: e.target.value })}
              placeholder="18500.00"
              className="dcare-input tabular-nums text-right"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Incident Location *
            </label>
            <input
              type="text"
              required
              value={formData.incidentLocation}
              onChange={(e) => setFormData({ ...formData, incidentLocation: e.target.value })}
              placeholder="Outer Ring Road, Mumbai"
              className="dcare-input"
            />
          </div>
        </div>

        <div className="text-[13.5px] font-semibold pb-2 pt-2 border-b" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}>
          Repair Details <span className="font-normal text-[12px]" style={{ color: 'var(--text-muted)' }}>(Optional)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Garage / Workshop
            </label>
            <input
              type="text"
              value={formData.garageName}
              onChange={(e) => setFormData({ ...formData, garageName: e.target.value })}
              placeholder="Apex Auto Care Center"
              className="dcare-input"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Invoice Number
            </label>
            <input
              type="text"
              value={formData.invoiceNumber}
              onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
              placeholder="INV-2026-891"
              className="dcare-input font-mono"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Incident Summary
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Briefly describe what happened and damaged parts..."
              className="dcare-input resize-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t flex justify-end gap-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <button type="button" onClick={() => navigate('/claims')} className="dcare-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="dcare-btn-primary">
            <span>{loading ? 'Saving…' : 'Save & Upload Documents'}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </form>
    </div>
  );
};
