import React, { useState, useEffect } from 'react';
import { Shield, Cpu, Lock, Sparkles } from 'lucide-react';

const BOOT_STAGES = [
  { label: 'Checking secure session', icon: Lock },
  { label: 'Connecting AI & risk engine', icon: Cpu },
  { label: 'Opening workspace', icon: Sparkles }
];

export const LaunchSplash = ({ ready = false, onFinish }) => {
  const [progress, setProgress] = useState(12);
  const [stageIdx, setStageIdx] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => { setProgress(48); setStageIdx(1); }, 320);
    const t2 = setTimeout(() => { setProgress(82); setStageIdx(2); }, 700);
    const t3 = setTimeout(() => { setProgress(100); }, 1020);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  useEffect(() => {
    if (ready && progress >= 100) {
      setExiting(true);
      const done = setTimeout(() => {
        onFinish?.();
      }, 360);
      return () => clearTimeout(done);
    }
  }, [ready, progress, onFinish]);

  const StageIcon = BOOT_STAGES[stageIdx].icon;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 transition-all duration-300 ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        backgroundColor: 'var(--bg-app)',
        backgroundImage:
          'radial-gradient(circle at 50% 42%, var(--accent-soft) 0%, transparent 55%)'
      }}
    >
      {/* Orbital Emblem */}
      <div className="relative w-32 h-32 flex items-center justify-center mb-7">
        <div
          className="absolute inset-0 rounded-full animate-pulse-ring"
          style={{ border: '2px solid var(--accent-solid)' }}
        />
        <svg className="absolute inset-0 w-full h-full animate-orbit" viewBox="0 0 128 128">
          <circle
            cx="64"
            cy="64"
            r="58"
            fill="none"
            stroke="var(--accent-border)"
            strokeWidth="1.5"
            strokeDasharray="10 8"
          />
          <circle cx="64" cy="6" r="4" fill="var(--accent-solid)" />
        </svg>
        <svg className="absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] animate-orbit-reverse" viewBox="0 0 104 104">
          <circle
            cx="52"
            cy="52"
            r="46"
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="1"
            strokeDasharray="4 8"
          />
        </svg>

        <div className="w-16 h-16 rounded-2xl dcare-brand-badge flex items-center justify-center animate-float">
          <Shield size={32} className="text-white preserve-white" />
        </div>
      </div>

      {/* Brand Wordmark */}
      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-2 mb-1">
          <h1 className="text-3xl sm:text-4xl font-heading font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            DCARE
          </h1>
          <span
            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' }}
          >
            Enterprise AI
          </span>
        </div>
        <p className="text-xs sm:text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          Document-Centric Automated Risk Evaluation Platform
        </p>
      </div>

      {/* Animated Progress Bar */}
      <div className="w-72 sm:w-80 space-y-2.5">
        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
          <div
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, var(--accent-from), var(--accent-to))',
              boxShadow: '0 0 14px var(--accent-glow)'
            }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: 'var(--text-secondary)' }}>
          <span className="flex items-center gap-1.5 truncate">
            <StageIcon size={12} style={{ color: 'var(--accent-text)' }} className="shrink-0 animate-pulse" />
            <span className="truncate">{BOOT_STAGES[stageIdx].label}</span>
          </span>
          <span className="font-bold ml-2" style={{ color: 'var(--accent-text)' }}>{progress}%</span>
        </div>
      </div>
    </div>
  );
};
