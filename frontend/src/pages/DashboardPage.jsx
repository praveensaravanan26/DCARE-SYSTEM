import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { AnimatedCounter, SkeletonDashboard } from '../components/LoadingStates';
import { formatDate, formatDateTime, formatCurrency, formatEnumLabel, formatDisplayText } from '../utils/dateFormat';
import {
  ArrowRight,
  Plus,
  ShieldAlert,
  UserCheck,
  UserX,
  ScrollText,
  Users
} from 'lucide-react';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isCustomer, isOfficer, isInvestigator, isAdmin } = useAuth();

  const [claims, setClaims] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [users, setUsers] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user?.role, user?.userId]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const [claimsData, usersData, pendingData, logsData] = await Promise.all([
          api.getClaims().catch(() => []),
          api.getUsers().catch(() => []),
          api.getPendingApprovals().catch(() => []),
          api.getAuditLogs().catch(() => [])
        ]);
        setClaims(claimsData || []);
        setUsers(usersData || []);
        setPendingApprovals(pendingData || []);
        setAuditLogs(logsData || []);
      } else if (isCustomer) {
        const [claimsData, policiesData] = await Promise.all([
          api.getClaims().catch(() => []),
          api.getPolicies().catch(() => [])
        ]);
        setClaims(claimsData || []);
        setPolicies(policiesData || []);
      } else {
        const claimsData = await api.getClaims().catch(() => []);
        setClaims(claimsData || []);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickApprove = async (userId, name) => {
    try {
      await api.approveUser(userId);
      toast.success(`Approved ${name}.`);
      loadDashboardData();
    } catch (err) {
      toast.error(err.message || 'Approval failed.');
    }
  };

  const handleQuickReject = async (userId, name) => {
    try {
      await api.rejectUser(userId);
      toast.info(`Rejected ${name}.`);
      loadDashboardData();
    } catch (err) {
      toast.error(err.message || 'Rejection failed.');
    }
  };

  if (loading) {
    return <SkeletonDashboard />;
  }

  // =========================================================================
  // 1. SYSTEM ADMIN CONSOLE
  // =========================================================================
  if (isAdmin) {
    return (
      <div className="page-wrapper">
        <header className="yrp-header">
          <div>
            <h1 className="yrp-header__title">Admin Console</h1>
            <p className="yrp-header__sub">User access control, staff approvals, and system audit activity.</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/audit-logs" className="dcare-btn-secondary">
              <ScrollText size={14} />
              <span>Audit Trail</span>
            </Link>
            <Link to="/admin" className="dcare-btn-primary">
              <Users size={14} />
              <span>Users &amp; Access</span>
            </Link>
          </div>
        </header>

        <section className="yrp-kpis">
          <div className="yrp-kpi animate-stagger-1">
            <span className="yrp-kpi__label">Total Accounts</span>
            <strong className="yrp-kpi__value"><AnimatedCounter value={users.length} /></strong>
          </div>
          <div className="yrp-kpi animate-stagger-2">
            <span className="yrp-kpi__label">Pending Approvals</span>
            <strong className="yrp-kpi__value" style={{ color: pendingApprovals.length > 0 ? 'var(--warning-text)' : 'var(--success-text)' }}>
              <AnimatedCounter value={pendingApprovals.length} />
            </strong>
          </div>
          <div className="yrp-kpi animate-stagger-3">
            <span className="yrp-kpi__label">Total Claims</span>
            <strong className="yrp-kpi__value"><AnimatedCounter value={claims.length} /></strong>
          </div>
          <div className="yrp-kpi yrp-kpi--accent animate-stagger-4">
            <span className="yrp-kpi__label">Audit Events</span>
            <strong className="yrp-kpi__value"><AnimatedCounter value={auditLogs.length} /></strong>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Pending Staff Approvals */}
          <div className="dcare-card p-0 overflow-hidden">
            <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="font-heading font-semibold text-[15px]">Pending Staff Approvals</h2>
              <Link to="/admin" className="text-[12.5px] font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-text)' }}>
                Manage <ArrowRight size={13} />
              </Link>
            </div>
            {pendingApprovals.length === 0 ? (
              <div className="px-5 py-8 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
                All staff accounts are approved.
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {pendingApprovals.map((req) => (
                  <div key={req.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-[13.5px] truncate">{req.fullName}</div>
                      <div className="text-[12px] truncate" style={{ color: 'var(--text-muted)' }}>
                        {req.email} &bull; {formatEnumLabel(req.role?.replace('ROLE_', ''))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" onClick={() => handleQuickApprove(req.id, req.fullName)} className="dcare-btn-primary py-1.5 px-2.5 text-[12px]">
                        <UserCheck size={13} /> Approve
                      </button>
                      <button type="button" onClick={() => handleQuickReject(req.id, req.fullName)} className="dcare-btn-secondary py-1.5 px-2.5 text-[12px]">
                        <UserX size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Audit Activity */}
          <div className="dcare-card p-0 overflow-hidden">
            <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="font-heading font-semibold text-[15px]">Recent Audit Activity (IST)</h2>
              <Link to="/audit-logs" className="text-[12.5px] font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-text)' }}>
                View all <ArrowRight size={13} />
              </Link>
            </div>
            {auditLogs.length === 0 ? (
              <div className="px-5 py-8 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
                No audit events recorded yet.
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {auditLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="px-5 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="badge badge-info">{formatEnumLabel(log.action)}</span>
                        <span className="text-[12px] font-medium truncate">{log.userEmail}</span>
                      </div>
                      <p className="text-[12px] mt-1 truncate" style={{ color: 'var(--text-secondary)' }}>
                        {formatDisplayText(log.description)}
                      </p>
                    </div>
                    <span className="text-[11px] tabular-nums whitespace-nowrap shrink-0" style={{ color: 'var(--text-muted)' }}>
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. FRAUD INVESTIGATOR (SIU) DESK
  // =========================================================================
  if (isInvestigator) {
    const flagged = claims
      .filter(
        (c) =>
          c.riskLevel === 'HIGH' ||
          c.riskLevel === 'CRITICAL' ||
          c.riskLevel === 'MEDIUM' ||
          c.status === 'INVESTIGATION' ||
          c.status === 'ENHANCED_REVIEW'
      )
      .sort((a, b) => Number(b.riskScore || 0) - Number(a.riskScore || 0));

    const highCrit = flagged.filter((c) => c.riskLevel === 'HIGH' || c.riskLevel === 'CRITICAL');
    const activeSiu = flagged.filter((c) => c.status === 'INVESTIGATION');
    const exposure = flagged.reduce((sum, c) => sum + (Number(c.claimedAmount) || 0), 0);

    return (
      <div className="page-wrapper">
        <header className="yrp-header">
          <div>
            <h1 className="yrp-header__title">SIU Investigation Desk</h1>
            <p className="yrp-header__sub">High-risk claims, duplicate alerts, and SHAP fraud indicators.</p>
          </div>
          <Link to="/investigations" className="dcare-btn-primary">
            <ShieldAlert size={15} />
            <span>Open Full Queue</span>
          </Link>
        </header>

        <section className="yrp-kpis">
          <div className="yrp-kpi animate-stagger-1">
            <span className="yrp-kpi__label">Flagged Cases</span>
            <strong className="yrp-kpi__value"><AnimatedCounter value={flagged.length} /></strong>
          </div>
          <div className="yrp-kpi animate-stagger-2">
            <span className="yrp-kpi__label">High / Critical Risk</span>
            <strong className="yrp-kpi__value" style={{ color: 'var(--danger-text)' }}>
              <AnimatedCounter value={highCrit.length} />
            </strong>
          </div>
          <div className="yrp-kpi animate-stagger-3">
            <span className="yrp-kpi__label">Active SIU</span>
            <strong className="yrp-kpi__value" style={{ color: 'var(--warning-text)' }}>
              <AnimatedCounter value={activeSiu.length} />
            </strong>
          </div>
          <div className="yrp-kpi yrp-kpi--accent animate-stagger-4">
            <span className="yrp-kpi__label">Exposure at Risk</span>
            <strong className="yrp-kpi__value">
              <AnimatedCounter value={exposure} prefix="₹" decimals={0} />
            </strong>
          </div>
        </section>

        <div className="dcare-card p-0 overflow-hidden">
          <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="font-heading font-semibold text-[15px]">Priority Fraud Cases</h2>
            <Link to="/investigations" className="text-[12.5px] font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-text)' }}>
              Full queue <ArrowRight size={13} />
            </Link>
          </div>
          {flagged.length === 0 ? (
            <div className="p-6">
              <div className="yrp-empty text-[13px]">
                <strong style={{ color: 'var(--text-primary)' }}>No flagged cases</strong>
                <span>All active claims are currently below the SIU threshold.</span>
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
                    <th>Risk Score</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {flagged.map((c) => (
                    <tr key={c.id} onClick={() => navigate(`/claims/${c.id}/risk`)} className="cursor-pointer">
                      <td className="font-semibold" style={{ color: 'var(--accent-text)' }}>{c.claimNumber}</td>
                      <td className="tabular-nums whitespace-nowrap">{formatDate(c.incidentDate)}</td>
                      <td>
                        <div className="font-medium">{c.policyNumber}</div>
                        <div className="text-[11.5px] font-mono" style={{ color: 'var(--text-muted)' }}>{c.vehicleNumber}</div>
                      </td>
                      <td className="text-right font-semibold tabular-nums whitespace-nowrap">{formatCurrency(c.claimedAmount)}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={c.riskLevel} type="risk" />
                          <span className="text-[12.5px] font-bold tabular-nums">{Number(c.riskScore || 0).toFixed(1)}</span>
                        </div>
                      </td>
                      <td className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Link to={`/claims/${c.id}/risk`} className="dcare-btn-primary py-1 px-2.5 text-[12px]">
                          Inspect
                        </Link>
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
  }

  // =========================================================================
  // 3. CLAIM OFFICER REVIEW DESK
  // =========================================================================
  if (isOfficer) {
    const reviewQueue = claims.filter((c) =>
      ['SUBMITTED', 'DOCUMENT_PROCESSING', 'VALIDATION_REQUIRED', 'RISK_ASSESSED', 'ENHANCED_REVIEW'].includes(c.status)
    );
    const stpEligible = claims.filter((c) => c.riskLevel === 'LOW' && c.status !== 'APPROVED' && c.status !== 'REJECTED');
    const escalated = claims.filter((c) => c.status === 'INVESTIGATION' || c.riskLevel === 'HIGH' || c.riskLevel === 'CRITICAL');
    const totalVolume = claims.reduce((sum, c) => sum + (Number(c.claimedAmount) || 0), 0);

    return (
      <div className="page-wrapper">
        <header className="yrp-header">
          <div>
            <h1 className="yrp-header__title">Claim Review Desk</h1>
            <p className="yrp-header__sub">Verify uploaded documents, run risk checks, and approve eligible claims.</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/analytics" className="dcare-btn-secondary">Analytics</Link>
            <Link to="/claims" className="dcare-btn-primary">All Claims</Link>
          </div>
        </header>

        <section className="yrp-kpis">
          <div className="yrp-kpi animate-stagger-1">
            <span className="yrp-kpi__label">Pending Review</span>
            <strong className="yrp-kpi__value" style={{ color: 'var(--warning-text)' }}>
              <AnimatedCounter value={reviewQueue.length} />
            </strong>
          </div>
          <div className="yrp-kpi animate-stagger-2">
            <span className="yrp-kpi__label">STP Eligible</span>
            <strong className="yrp-kpi__value" style={{ color: 'var(--success-text)' }}>
              <AnimatedCounter value={stpEligible.length} />
            </strong>
          </div>
          <div className="yrp-kpi animate-stagger-3">
            <span className="yrp-kpi__label">Flagged / SIU</span>
            <strong className="yrp-kpi__value" style={{ color: 'var(--danger-text)' }}>
              <AnimatedCounter value={escalated.length} />
            </strong>
          </div>
          <div className="yrp-kpi yrp-kpi--accent animate-stagger-4">
            <span className="yrp-kpi__label">Total Claim Volume</span>
            <strong className="yrp-kpi__value">
              <AnimatedCounter value={totalVolume} prefix="₹" decimals={0} />
            </strong>
          </div>
        </section>

        <div className="dcare-card p-0 overflow-hidden">
          <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="font-heading font-semibold text-[15px]">Claims Awaiting Review</h2>
            <Link to="/claims" className="text-[12.5px] font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-text)' }}>
              View all <ArrowRight size={13} />
            </Link>
          </div>
          {reviewQueue.length === 0 ? (
            <div className="p-6">
              <div className="yrp-empty text-[13px]">
                <strong style={{ color: 'var(--text-primary)' }}>Queue is clear</strong>
                <span>All submitted claims have been processed.</span>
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
                    <th>Risk</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reviewQueue.map((c) => (
                    <tr key={c.id} onClick={() => navigate(`/claims/${c.id}`)} className="cursor-pointer">
                      <td>
                        <div className="font-semibold" style={{ color: 'var(--accent-text)' }}>{c.claimNumber}</div>
                        <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>{formatEnumLabel(c.claimType)}</div>
                      </td>
                      <td className="tabular-nums whitespace-nowrap">{formatDate(c.incidentDate)}</td>
                      <td>
                        <div className="font-medium">{c.policyNumber}</div>
                        <div className="text-[11.5px] font-mono" style={{ color: 'var(--text-muted)' }}>{c.vehicleNumber}</div>
                      </td>
                      <td className="text-right font-semibold tabular-nums whitespace-nowrap">{formatCurrency(c.claimedAmount)}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={c.riskLevel} type="risk" />
                          {Number(c.riskScore) > 0 && (
                            <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                              {Number(c.riskScore).toFixed(0)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Link to={`/claims/${c.id}/risk`} className="dcare-btn-secondary py-1 px-2.5 text-[12px]">
                          Review
                        </Link>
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
  }

  // =========================================================================
  // 4. POLICYHOLDER (CUSTOMER) PORTAL
  // =========================================================================
  const inProgress = claims.filter((c) => !['APPROVED', 'REJECTED', 'CLOSED'].includes(c.status));
  const approvedClaims = claims.filter((c) => c.status === 'APPROVED');
  const totalClaimed = claims.reduce((sum, c) => sum + (Number(c.claimedAmount) || 0), 0);
  const activePolicy = policies[0] || null;

  return (
    <div className="page-wrapper">
      <header className="yrp-header">
        <div>
          <h1 className="yrp-header__title">Welcome, {user?.fullName?.split(' ')[0] || 'User'}</h1>
          <p className="yrp-header__sub">File motor claims, upload invoices, and track claim status.</p>
        </div>

        <Link to="/claims/new" className="dcare-btn-primary">
          <Plus size={15} />
          <span>New Claim</span>
        </Link>
      </header>

      <section className="yrp-kpis">
        <div className="yrp-kpi animate-stagger-1">
          <span className="yrp-kpi__label">My Claims</span>
          <strong className="yrp-kpi__value"><AnimatedCounter value={claims.length} /></strong>
        </div>
        <div className="yrp-kpi animate-stagger-2">
          <span className="yrp-kpi__label">In Progress</span>
          <strong className="yrp-kpi__value" style={{ color: 'var(--warning-text)' }}>
            <AnimatedCounter value={inProgress.length} />
          </strong>
        </div>
        <div className="yrp-kpi animate-stagger-3">
          <span className="yrp-kpi__label">Approved</span>
          <strong className="yrp-kpi__value" style={{ color: 'var(--success-text)' }}>
            <AnimatedCounter value={approvedClaims.length} />
          </strong>
        </div>
        <div className="yrp-kpi yrp-kpi--accent animate-stagger-4">
          <span className="yrp-kpi__label">Total Claimed</span>
          <strong className="yrp-kpi__value">
            <AnimatedCounter value={totalClaimed} prefix="₹" decimals={0} />
          </strong>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 dcare-card p-0 overflow-hidden">
          <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="font-heading font-semibold text-[15px]">My Recent Claims</h2>
            <Link to="/claims" className="text-[12.5px] font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-text)' }}>
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {claims.length === 0 ? (
            <div className="p-6">
              <div className="yrp-empty">
                <strong style={{ color: 'var(--text-primary)' }}>No claims filed yet</strong>
                <span className="text-[12.5px]">Submit your first claim to get started.</span>
                <Link to="/claims/new" className="dcare-btn-primary mt-2">
                  <Plus size={14} /> New Claim
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="dcare-table">
                <thead>
                  <tr>
                    <th>Claim</th>
                    <th>Incident Date</th>
                    <th>Vehicle</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.slice(0, 6).map((c) => (
                    <tr key={c.id} onClick={() => navigate(`/claims/${c.id}`)} className="cursor-pointer">
                      <td>
                        <div className="font-semibold" style={{ color: 'var(--accent-text)' }}>{c.claimNumber}</div>
                        <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>{formatEnumLabel(c.claimType)}</div>
                      </td>
                      <td className="tabular-nums whitespace-nowrap">{formatDate(c.incidentDate)}</td>
                      <td className="font-mono text-[12.5px]">{c.vehicleNumber}</td>
                      <td className="text-right font-semibold tabular-nums whitespace-nowrap">{formatCurrency(c.claimedAmount)}</td>
                      <td><StatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="dcare-card space-y-3 h-fit">
          <h2 className="font-heading font-semibold text-[15px]">My Active Policy</h2>
          {activePolicy ? (
            <div className="space-y-2.5 text-[13px]">
              <div className="flex justify-between py-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Policy No.</span>
                <span className="font-mono font-semibold">{activePolicy.policyNumber}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Vehicle</span>
                <span className="font-mono font-semibold">{activePolicy.vehicleNumber}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Plan</span>
                <span className="font-medium">{formatEnumLabel(activePolicy.policyType)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span style={{ color: 'var(--text-muted)' }}>Coverage</span>
                <span className="font-semibold tabular-nums" style={{ color: 'var(--success-text)' }}>
                  {formatCurrency(activePolicy.coverageAmount)}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
              No linked motor policy on this account yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
