import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FileText, FolderOpen, ShieldAlert, Check } from 'lucide-react';

/**
 * Guided claim navigation bar:
 * - Policyholders see: 1. Claim Details -> 2. Documents
 * - Staff reviewers see: 1. Claim Details -> 2. Documents -> 3. Risk & Decision
 */
export const ClaimStepper = ({ claimId, activeStep = 'overview', docCount = null, riskScore = null }) => {
  const { canReview } = useAuth();
  const steps = [
    {
      key: 'overview',
      num: '1',
      label: 'Claim Details',
      to: `/claims/${claimId}`,
      icon: FileText
    },
    {
      key: 'documents',
      num: '2',
      label: docCount !== null ? `Documents (${docCount})` : 'Documents',
      to: `/claims/${claimId}/documents`,
      icon: FolderOpen
    },
    ...(canReview
      ? [
          {
            key: 'risk',
            num: '3',
            label: riskScore !== null && Number(riskScore) > 0 ? `Risk (${Number(riskScore).toFixed(0)}/100)` : 'Risk & Decision',
            to: `/claims/${claimId}/risk`,
            icon: ShieldAlert
          }
        ]
      : [])
  ];

  const activeIndex = steps.findIndex((s) => s.key === activeStep);

  return (
    <nav className="yrp-tabs" aria-label="Claim workflow steps">
      {steps.map((s, idx) => {
        const isActive = s.key === activeStep;
        const isDone = idx < activeIndex;
        const Icon = s.icon;
        return (
          <Link
            key={s.key}
            to={s.to}
            className={`yrp-tab ${isActive ? 'yrp-tab--active' : ''}`}
          >
            <span
              className="w-5 h-5 rounded-full text-[11px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums"
              style={{
                backgroundColor: isActive ? 'var(--accent-solid)' : isDone ? 'var(--success-soft)' : 'var(--bg-elevated)',
                color: isActive ? 'var(--on-accent)' : isDone ? 'var(--success-text)' : 'var(--text-muted)'
              }}
            >
              {isDone ? <Check size={11} /> : s.num}
            </span>
            <Icon size={14} />
            <span>{s.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};
