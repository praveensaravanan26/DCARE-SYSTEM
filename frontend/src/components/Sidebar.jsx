import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  FileSpreadsheet,
  PlusCircle,
  ShieldAlert,
  BarChart3,
  ScrollText,
  ShieldCheck,
  X
} from 'lucide-react';

export const Sidebar = ({ mobileOpen = false, onClose }) => {
  const { user, isCustomer, isOfficer, isInvestigator, isAdmin } = useAuth();
  const [backendOnline, setBackendOnline] = useState(true);

  useEffect(() => {
    let active = true;
    const ping = async () => {
      try {
        const res = await fetch('/api/health');
        if (active) setBackendOnline(res.ok);
      } catch {
        if (active) setBackendOnline(false);
      }
    };
    ping();
    const timer = setInterval(ping, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
      isActive ? 'dcare-nav-active' : 'dcare-nav-idle'
    }`;

  const roleTitle = {
    ROLE_CUSTOMER: 'Policyholder',
    ROLE_CLAIM_OFFICER: 'Claim Officer',
    ROLE_FRAUD_INVESTIGATOR: 'Fraud Investigator',
    ROLE_ADMIN: 'System Admin'
  }[user?.role] || 'Workspace';

  const content = (
    <aside className="w-64 dcare-sidebar flex flex-col justify-between shrink-0 p-4 h-full">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 lg:hidden">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Menu
          </span>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg" style={{ color: 'var(--text-secondary)' }}>
            <X size={16} />
          </button>
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider px-3 mb-2 hidden lg:block" style={{ color: 'var(--text-muted)' }}>
            {roleTitle}
          </div>
          <nav className="space-y-1.5" onClick={onClose}>
            {/* Policyholder (Customer) */}
            {isCustomer && (
              <>
                <NavLink to="/dashboard" className={navItemClass}>
                  <LayoutDashboard size={16} />
                  <span>Dashboard</span>
                </NavLink>
                <NavLink to="/claims" className={navItemClass}>
                  <FileSpreadsheet size={16} />
                  <span>My Claims</span>
                </NavLink>
                <NavLink to="/claims/new" className={navItemClass}>
                  <PlusCircle size={16} />
                  <span>New Claim</span>
                </NavLink>
              </>
            )}

            {/* Claim Officer */}
            {isOfficer && (
              <>
                <NavLink to="/dashboard" className={navItemClass}>
                  <LayoutDashboard size={16} />
                  <span>Review Desk</span>
                </NavLink>
                <NavLink to="/claims" className={navItemClass}>
                  <FileSpreadsheet size={16} />
                  <span>All Claims</span>
                </NavLink>
                <NavLink to="/analytics" className={navItemClass}>
                  <BarChart3 size={16} />
                  <span>Analytics</span>
                </NavLink>
              </>
            )}

            {/* Fraud Investigator (SIU) */}
            {isInvestigator && (
              <>
                <NavLink to="/dashboard" className={navItemClass}>
                  <LayoutDashboard size={16} />
                  <span>SIU Desk</span>
                </NavLink>
                <NavLink to="/investigations" className={navItemClass}>
                  <ShieldAlert size={16} />
                  <span>Investigations</span>
                </NavLink>
                <NavLink to="/claims" className={navItemClass}>
                  <FileSpreadsheet size={16} />
                  <span>All Claims</span>
                </NavLink>
                <NavLink to="/analytics" className={navItemClass}>
                  <BarChart3 size={16} />
                  <span>Analytics</span>
                </NavLink>
              </>
            )}

            {/* System Admin */}
            {isAdmin && (
              <>
                <NavLink to="/dashboard" className={navItemClass}>
                  <LayoutDashboard size={16} />
                  <span>Admin Console</span>
                </NavLink>
                <NavLink to="/admin" className={navItemClass}>
                  <ShieldCheck size={16} />
                  <span>Users &amp; Access</span>
                </NavLink>
                <NavLink to="/audit-logs" className={navItemClass}>
                  <ScrollText size={16} />
                  <span>Audit Trail</span>
                </NavLink>
                <NavLink to="/investigations" className={navItemClass}>
                  <ShieldAlert size={16} />
                  <span>Investigations</span>
                </NavLink>
                <NavLink to="/claims" className={navItemClass}>
                  <FileSpreadsheet size={16} />
                  <span>All Claims</span>
                </NavLink>
                <NavLink to="/analytics" className={navItemClass}>
                  <BarChart3 size={16} />
                  <span>Analytics</span>
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </div>

      <div className="pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div
          className="px-3.5 py-2.5 rounded-xl border flex items-center justify-between"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            {roleTitle}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color: backendOnline ? 'var(--success-text)' : 'var(--warning-text)' }}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: backendOnline ? 'var(--success-text)' : 'var(--warning-text)' }} />
            {backendOnline ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex shrink-0">{content}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex animate-fade-in">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
