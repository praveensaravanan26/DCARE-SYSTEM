import React from 'react';
import { ArrowRight } from 'lucide-react';
import { formatDisplayText, formatEnumLabel } from '../utils/dateFormat';

export const ConsistencyMatrix = ({ validations = [] }) => {
  if (!validations || validations.length === 0) {
    return (
      <div className="yrp-empty text-[13px]">
        <strong style={{ color: 'var(--text-primary)' }}>No document checks yet</strong>
        <span>Upload supporting documents and run Risk Check to verify dates, amounts, and vehicle plates.</span>
      </div>
    );
  }

  const passedCount = validations.filter((v) => v.status === 'PASSED').length;

  return (
    <div className="dcare-card p-0 overflow-hidden">
      <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3 className="font-heading font-semibold text-[15px]" style={{ color: 'var(--text-primary)' }}>
          Document Checks
        </h3>
        <span className="badge badge-neutral tabular-nums">
          {passedCount} / {validations.length} Passed
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="dcare-table">
          <thead>
            <tr>
              <th>Check</th>
              <th>Result</th>
              <th>Source</th>
              <th>Found</th>
              <th>Expected</th>
            </tr>
          </thead>
          <tbody>
            {validations.map((val, idx) => {
              const badgeCls =
                val.status === 'PASSED' ? 'badge-low' : val.status === 'WARNING' ? 'badge-medium' : 'badge-critical';
              const badgeLabel =
                val.status === 'PASSED' ? 'Passed' : val.status === 'WARNING' ? 'Warning' : 'Mismatch';

              return (
                <tr key={val.id || idx}>
                  <td>
                    <div className="font-semibold text-[13px]" style={{ color: 'var(--text-primary)' }}>
                      {formatEnumLabel(val.ruleName)}
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {formatDisplayText(val.description)}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${badgeCls}`}>{badgeLabel}</span>
                  </td>
                  <td className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      {formatEnumLabel(val.sourceDocumentType || 'DOC')}
                      <ArrowRight size={11} />
                      {formatEnumLabel(val.targetDocumentType || 'CLAIM')}
                    </span>
                  </td>
                  <td className="font-mono text-[12px] font-medium" style={{ color: 'var(--warning-text)' }}>
                    {formatDisplayText(val.detectedValue) || '—'}
                  </td>
                  <td className="font-mono text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    {formatDisplayText(val.expectedValue) || '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
