import React from 'react';
import { formatEnumLabel } from '../utils/dateFormat';

export const StatusBadge = ({ status, type = 'status' }) => {
  if (type === 'risk') {
    const risk = String(status || 'LOW').toUpperCase();
    const map = {
      LOW: { label: 'Low Risk', cls: 'badge-low' },
      MEDIUM: { label: 'Medium Risk', cls: 'badge-medium' },
      HIGH: { label: 'High Risk', cls: 'badge-high' },
      CRITICAL: { label: 'Critical', cls: 'badge-critical' }
    };
    const cfg = map[risk] || { label: formatEnumLabel(risk), cls: 'badge-neutral' };
    return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
  }

  const s = String(status || 'DRAFT').toUpperCase();
  const map = {
    DRAFT: { label: 'Draft', cls: 'badge-neutral' },
    SUBMITTED: { label: 'Submitted', cls: 'badge-info' },
    DOCUMENT_PROCESSING: { label: 'Processing', cls: 'badge-medium' },
    VALIDATION_REQUIRED: { label: 'Needs Info', cls: 'badge-medium' },
    RISK_ASSESSED: { label: 'Assessed', cls: 'badge-info' },
    ENHANCED_REVIEW: { label: 'In Review', cls: 'badge-high' },
    APPROVED: { label: 'Approved', cls: 'badge-low' },
    REJECTED: { label: 'Rejected', cls: 'badge-critical' },
    INVESTIGATION: { label: 'Investigating', cls: 'badge-high' },
    CLOSED: { label: 'Closed', cls: 'badge-neutral' }
  };
  const cfg = map[s] || { label: formatEnumLabel(s), cls: 'badge-neutral' };
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
};
