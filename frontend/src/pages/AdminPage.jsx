import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { SkeletonTable } from '../components/LoadingStates';
import { formatDate, formatEnumLabel } from '../utils/dateFormat';
import { UserCheck, UserX, RefreshCw } from 'lucide-react';

export const AdminPage = () => {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allUsers, pending] = await Promise.all([
        api.getUsers().catch(() => []),
        api.getPendingApprovals().catch(() => [])
      ]);
      setUsers(allUsers || []);
      setPendingApprovals(pending || []);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId, userName) => {
    try {
      await api.approveUser(userId);
      toast.success(`Approved ${userName}.`);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Approval failed.');
    }
  };

  const handleReject = async (userId, userName) => {
    if (!window.confirm(`Reject staff request for ${userName}?`)) return;
    try {
      await api.rejectUser(userId);
      toast.info(`Rejected ${userName}.`);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Rejection failed.');
    }
  };

  const handleToggleUser = async (userId) => {
    try {
      await api.toggleUserStatus(userId);
      toast.success('User status updated.');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Could not update status.');
    }
  };

  const roleLabel = (role) =>
    ({
      ROLE_CLAIM_OFFICER: 'Claim Officer',
      ROLE_FRAUD_INVESTIGATOR: 'Investigator',
      ROLE_ADMIN: 'Admin',
      ROLE_CUSTOMER: 'Policyholder'
    }[role] || formatEnumLabel(role));

  return (
    <div className="page-wrapper">
      <header className="yrp-header">
        <div>
          <h1 className="yrp-header__title">Users &amp; Access</h1>
          <p className="yrp-header__sub">Approve new staff requests and manage account access.</p>
        </div>
        <button type="button" onClick={loadData} disabled={loading} className="dcare-btn-secondary">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </header>

      {/* Pending Staff Clearances */}
      <div className="dcare-card p-0 overflow-hidden">
        <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="font-heading font-semibold text-[15px]">Pending Staff Approvals</h2>
          <span className={`badge ${pendingApprovals.length > 0 ? 'badge-medium' : 'badge-low'} tabular-nums`}>
            {pendingApprovals.length} Pending
          </span>
        </div>

        {pendingApprovals.length === 0 ? (
          <div className="px-5 py-6 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
            No pending staff requests.
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {pendingApprovals.map((req) => (
              <div key={req.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[13.5px]">{req.fullName}</span>
                    <span className="badge badge-info">{roleLabel(req.role)}</span>
                  </div>
                  <div className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {req.email} &bull; Applied {formatDate(req.createdAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => handleApprove(req.id, req.fullName)} className="dcare-btn-primary py-1.5 px-3 text-[12px]">
                    <UserCheck size={13} /> Approve
                  </button>
                  <button type="button" onClick={() => handleReject(req.id, req.fullName)} className="dcare-btn-secondary py-1.5 px-3 text-[12px]">
                    <UserX size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All Users Table */}
      <div className="dcare-card p-0 overflow-hidden">
        <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="font-heading font-semibold text-[15px]">All Accounts ({users.length})</h2>
        </div>

        {loading ? (
          <SkeletonTable rows={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="dcare-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Approval</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="font-semibold">{u.fullName}</div>
                      <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{u.email}</div>
                    </td>
                    <td><span className="badge badge-neutral">{roleLabel(u.role)}</span></td>
                    <td>
                      <span className={`badge ${u.isApproved ? 'badge-low' : u.approvalStatus === 'REJECTED' ? 'badge-critical' : 'badge-medium'}`}>
                        {formatEnumLabel(u.approvalStatus || (u.isApproved ? 'APPROVED' : 'PENDING'))}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge-low' : 'badge-critical'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="tabular-nums whitespace-nowrap">{formatDate(u.createdAt)}</td>
                    <td className="text-right">
                      {u.role !== 'ROLE_ADMIN' ? (
                        <button type="button" onClick={() => handleToggleUser(u.id)} className="dcare-btn-secondary py-1 px-2.5 text-[12px]">
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Protected</span>
                      )}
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
