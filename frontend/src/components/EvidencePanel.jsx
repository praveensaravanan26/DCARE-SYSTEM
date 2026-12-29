import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { formatDisplayText, formatEnumLabel } from '../utils/dateFormat';

export const EvidencePanel = ({ evidence = [] }) => {
  if (!evidence || evidence.length === 0) {
    return (
      <div className="dcare-card flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success-text)' }}
        >
          <ShieldCheck size={18} />
        </div>
        <div>
          <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            No fraud signals found
          </div>
          <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            All checked documents and claim history look consistent.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dcare-card p-0 overflow-hidden">
      <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3 className="font-heading font-semibold text-[15px]" style={{ color: 'var(--text-primary)' }}>
          Flagged Evidence
        </h3>
        <span className="badge badge-high tabular-nums">{evidence.length} Findings</span>
      </div>

      <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
        {evidence.map((item, idx) => {
          const sevCls =
            item.severity === 'CRITICAL' ? 'badge-critical' : item.severity === 'HIGH' ? 'badge-high' : 'badge-medium';
          return (
            <div key={item.id || idx} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatEnumLabel(item.evidenceType || 'RISK_INDICATOR')}
                  </span>
                  <span className={`badge ${sevCls}`}>{formatEnumLabel(item.severity)}</span>
                </div>
                <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                  {formatDisplayText(item.description)}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0 text-[12px] tabular-nums">
                <div className="text-right">
                  <div style={{ color: 'var(--text-muted)' }}>{formatEnumLabel(item.sourceDocument || 'Claim')}</div>
                  <div className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatDisplayText(item.detectedValue) || '—'}
                  </div>
                </div>
                <span className="badge badge-high font-mono">+{item.contributionScore || 0}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
