import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { CustomSelect } from '../components/CustomSelect';
import { DEMO_PERSONAS } from '../utils/demoStore';
import {
  Shield,
  Lock,
  Mail,
  User,
  Phone,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Loader2
} from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'ROLE_CUSTOMER', label: 'Policyholder (Customer)', dot: '#16A34A' },
  { value: 'ROLE_CLAIM_OFFICER', label: 'Claim Review Officer (Staff)', dot: '#2563EB' },
  { value: 'ROLE_FRAUD_INVESTIGATOR', label: 'Fraud Risk Investigator (SIU)', dot: '#EA580C' }
];

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, register, loginDemo } = useAuth();
  const toast = useToast();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState('ROLE_CUSTOMER');

  const [error, setError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail, loginPass) => {
    setError('');
    setSuccessNotice('');
    setLoading(true);
    try {
      const res = await login(loginEmail.trim(), loginPass);
      toast.success(`Welcome back, ${res.fullName || loginEmail}!`);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.message || 'Authentication failed. Please verify credentials.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isRegister) {
      return performLogin(email, password);
    }

    setError('');
    setSuccessNotice('');
    setLoading(true);
    try {
      const payload = {
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        role
      };
      const res = await register(payload);
      if (res.isApproved === false || !res.token) {
        const msg =
          res.message ||
          'Staff application received! Your account is queued for System Administrator approval.';
        setSuccessNotice(msg);
        toast.info('Staff application submitted for administrator clearance.');
        setIsRegister(false);
        setPassword('');
      } else {
        toast.success(`Account created! Welcome to DCARE, ${res.fullName}.`);
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err.message || 'Registration failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const isStaffRole = role === 'ROLE_CLAIM_OFFICER' || role === 'ROLE_FRAUD_INVESTIGATOR';

  return (
    <div className="min-h-screen flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Top-right live theme selector */}
      <div className="absolute top-5 right-5 z-20">
        <ThemeSwitcher />
      </div>

      {/* Ambient animated glowing orbs */}
      <div
        className="absolute -top-20 left-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none animate-float"
        style={{ backgroundColor: 'var(--mesh-1)' }}
      />
      <div
        className="absolute -bottom-24 right-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none animate-float"
        style={{ backgroundColor: 'var(--mesh-2)', animationDelay: '1.5s' }}
      />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10 mb-6 animate-stagger-1">
        <div className="relative w-16 h-16 mx-auto mb-4 flex items-center justify-center">
          <div className="absolute inset-0 rounded-2xl animate-pulse-ring" style={{ border: '2px solid var(--accent-solid)' }} />
          <div className="w-16 h-16 rounded-2xl dcare-brand-badge flex items-center justify-center">
            <Shield size={30} className="text-white preserve-white" />
          </div>
        </div>
        <h1 className="text-2xl font-heading font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          DCARE
        </h1>
        <p className="mt-1 text-[13px]" style={{ color: 'var(--text-muted)' }}>
          Motor Insurance Claims &amp; Risk Workspace
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10 animate-stagger-2">
        <div className="dcare-card p-7 sm:p-8">
          {/* Tabs */}
          <div className="flex border-b mb-6" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => { setIsRegister(false); setError(''); }}
              className="pb-3 text-xs font-bold uppercase tracking-wider border-b-2 mr-6 transition-all"
              style={{
                borderColor: !isRegister ? 'var(--accent-solid)' : 'transparent',
                color: !isRegister ? 'var(--accent-text)' : 'var(--text-muted)'
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsRegister(true); setError(''); setSuccessNotice(''); }}
              className="pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all"
              style={{
                borderColor: isRegister ? 'var(--accent-solid)' : 'transparent',
                color: isRegister ? 'var(--accent-text)' : 'var(--text-muted)'
              }}
            >
              Register Account
            </button>
          </div>

          {successNotice && (
            <div className="mb-5 p-3.5 rounded-xl bg-blue-950/60 border border-blue-800/50 text-blue-200 text-xs flex items-start gap-2.5 animate-fade-in">
              <CheckCircle2 size={16} className="text-blue-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Registration Submitted</div>
                <div className="mt-0.5 leading-relaxed">{successNotice}</div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-950/50 border border-red-800/50 text-red-200 text-xs flex items-start gap-2.5 animate-fade-in">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Authentication Error</div>
                <div className="mt-0.5 leading-relaxed">{error}</div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Full Name *
                  </label>
                  <div className="relative">
                    <User size={15} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Johnathan Miller"
                      className="dcare-input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Role *
                  </label>
                  <CustomSelect value={role} onChange={setRole} options={ROLE_OPTIONS} />
                </div>

                {isStaffRole && (
                  <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/40 text-amber-300 text-[11px] leading-relaxed flex items-start gap-2">
                    <ShieldAlert size={14} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Enterprise Policy:</strong> Staff accounts require System Administrator clearance before first login.
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone size={15} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91-98200-01099"
                      className="dcare-input pl-10 font-mono"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Email *
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@dcare.local"
                  className="dcare-input pl-10 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Password *
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="dcare-input pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full dcare-btn-primary justify-center py-2.5 mt-2 text-sm font-bold"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>{isRegister ? 'Submit Registration' : 'Sign In'}</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Role Login */}
          {!isRegister && (
            <div className="mt-6 pt-5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Quick Demo
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {DEMO_PERSONAS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      loginDemo(p.key);
                      toast.info(`Signed in as ${p.label}.`);
                      navigate('/dashboard');
                    }}
                    className="p-2.5 rounded-xl border text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-card)'
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.accent }} />
                      <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {p.label}
                      </span>
                    </div>
                    <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                      {p.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
