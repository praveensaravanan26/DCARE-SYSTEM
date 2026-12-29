import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../api/client';
import { SkeletonTable } from '../components/LoadingStates';
import { CustomSelect } from '../components/CustomSelect';
import { DateInput } from '../components/DateInput';
import { formatDateTime, prettyDate, formatEnumLabel, formatDisplayText, toIstIsoDate } from '../utils/dateFormat';
import { Search, RefreshCw, X } from 'lucide-react';

const ACTION_OPTIONS = [
  { value: 'ALL', label: 'All Actions' },
  { value: 'LOGIN', label: 'Login' },
  { value: 'LOGOUT', label: 'Logout' },
  { value: 'CLAIM_CREATED', label: 'Claim Created' },
  { value: 'DOCUMENT_UPLOADED', label: 'Document Uploaded' },
  { value: 'OCR_COMPLETED', label: 'OCR Completed' },
  { value: 'FIELD_CORRECTED', label: 'Field Corrected' },
  { value: 'RISK_CALCULATED', label: 'Risk Calculated' },
  { value: 'DECISION_MADE', label: 'Decision Made' }
];

export const AuditLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await api.getAuditLogs();
      setLogs(data || []);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((l) => {
      const matchesAction = filterAction === 'ALL' || l.action === filterAction;
      const matchesSearch =
        !q ||
        l.userEmail?.toLowerCase().includes(q) ||
        l.description?.toLowerCase().includes(q) ||
        l.entityType?.toLowerCase().includes(q);
      const dayIso = toIstIsoDate(l.createdAt);
      const matchesFrom = !fromDate || (dayIso && dayIso >= fromDate);
      const matchesTo = !toDate || (dayIso && dayIso <= toDate);
      return matchesAction && matchesSearch && matchesFrom && matchesTo;
    });
  }, [logs, filterAction, searchTerm, fromDate, toDate]);

  const hasFilters = Boolean(searchTerm || filterAction !== 'ALL' || fromDate || toDate);
  const clearAll = () => {
    setSearchTerm('');
    setFilterAction('ALL');
    setFromDate('');
    setToDate('');
  };

  return (
    <div className="page-wrapper">
      <header className="yrp-header">
        <div>
          <h1 className="yrp-header__title">Audit Trail</h1>
          <p className="yrp-header__sub">Complete log of logins, uploads, risk checks, and decisions.</p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <div className="relative w-56 sm:w-64">
            <Search size={14} className="absolute left-3 top-2.5" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search user or event…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="dcare-input h-9 pl-8 text-[13px]"
            />
          </div>

          <button type="button" onClick={loadLogs} className="dcare-btn-secondary h-9 px-2.5" title="Refresh">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <section className="dcare-card p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end">
          <div>
            <label htmlFor="audit-from" className="block text-[11.5px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
              From Date
            </label>
            <DateInput id="audit-from" size="sm" value={fromDate} onChange={setFromDate} showClear />
          </div>
          <div>
            <label htmlFor="audit-to" className="block text-[11.5px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
              To Date
            </label>
            <DateInput id="audit-to" size="sm" value={toDate} onChange={setToDate} showClear />
          </div>
          <div>
            <label htmlFor="audit-action" className="block text-[11.5px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
              Action
            </label>
            <CustomSelect id="audit-action" size="sm" value={filterAction} onChange={setFilterAction} options={ACTION_OPTIONS} />
          </div>
          <div className="flex items-end">
            {hasFilters && (
              <button type="button" onClick={clearAll} className="dcare-btn-secondary h-9 px-3 text-[12.5px]">
                <X size={13} /> Clear
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="dcare-card p-0 overflow-hidden">
        {loading ? (
          <SkeletonTable rows={7} />
        ) : filteredLogs.length === 0 ? (
          <div className="p-6">
            <div className="yrp-empty text-[13px]">
              <strong style={{ color: 'var(--text-primary)' }}>No events found</strong>
              <span>Try adjusting the search or date filter.</span>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="dcare-table">
              <thead>
                <tr>
                  <th>Time (IST)</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap tabular-nums" title={formatDateTime(l.createdAt, { seconds: true })}>
                      <div className="text-[12.5px] font-medium">{formatDateTime(l.createdAt)}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{prettyDate(l.createdAt)}</div>
                    </td>
                    <td className="text-[12.5px] font-medium">{l.userEmail}</td>
                    <td>
                      <span className="badge badge-info">{formatEnumLabel(l.action)}</span>
                    </td>
                    <td className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      {formatEnumLabel(l.entityType)}
                    </td>
                    <td className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                      {formatDisplayText(l.description)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
