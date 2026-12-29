import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ThemeSwitcher } from './ThemeSwitcher';
import { Shield, LogOut, Menu, Clock } from 'lucide-react';

const formatTimer = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const Navbar = ({ onToggleMenu }) => {
  const { user, logout, isDemo, demoRemainingSec } = useAuth();
  const toast = useToast();

  const roleLabel = {
    ROLE_ADMIN: 'Admin',
    ROLE_CLAIM_OFFICER: 'Claim Officer',
    ROLE_FRAUD_INVESTIGATOR: 'Investigator',
    ROLE_CUSTOMER: 'Policyholder'
  }[user?.role] || 'User';

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out.');
  };

  const expiringSoon = isDemo && demoRemainingSec <= 120;

  return (
    <header className="dcare-navbar h-14 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMenu}
          className="lg:hidden p-1.5 rounded-lg border transition"
          style={{ borderColor: 'var(--border-card)', color: 'var(--text-primary)' }}
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>

        <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg dcare-brand-badge flex items-center justify-center shrink-0">
            <Shield size={16} />
          </div>
          <div className="leading-tight truncate">
            <div className="font-heading font-bold text-[15px]" style={{ color: 'var(--text-primary)' }}>
              DCARE
            </div>
            <div className="text-[11px] hidden sm:block" style={{ color: 'var(--text-muted)' }}>
              Claims &amp; Risk Suite
            </div>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-2.5">
        {isDemo && (
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold tabular-nums border"
            style={{
              backgroundColor: expiringSoon ? 'var(--danger-soft)' : 'var(--warning-soft)',
              color: expiringSoon ? 'var(--danger-text)' : 'var(--warning-text)',
              borderColor: 'var(--border-card)'
            }}
            title="Browser-only demo sandbox. Auto-clears in 15 minutes without touching the server database."
          >
            <Clock size={12} />
            <span>Demo · {formatTimer(demoRemainingSec)}</span>
          </div>
        )}

        <ThemeSwitcher />

        <div className="h-5 w-px hidden sm:block" style={{ backgroundColor: 'var(--border-card)' }} />

        <div className="flex items-center gap-2.5">
          <div className="hidden md:block text-right leading-tight">
            <div className="text-[12.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {user?.fullName}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {roleLabel}
            </div>
          </div>

          <div
            className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs border shrink-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-card)',
              color: 'var(--text-primary)'
            }}
          >
            {user?.fullName?.charAt(0) || 'U'}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title={isDemo ? 'End demo & clear browser data' : 'Sign out'}
            className="p-2 rounded-lg transition hover:bg-rose-500/10"
            style={{ color: 'var(--text-muted)' }}
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </header>
  );
};
