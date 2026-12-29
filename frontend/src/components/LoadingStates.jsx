import React, { useState, useEffect } from 'react';
import { Cpu, FileSearch, ShieldAlert, Sparkles } from 'lucide-react';

export const AnimatedCounter = ({ value = 0, decimals = 0, prefix = '', suffix = '', duration = 700 }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(target * eased);
      if (elapsed < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  const formatted = decimals > 0
    ? display.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : Math.round(display).toLocaleString('en-IN');

  return <>{prefix}{formatted}{suffix}</>;
};

export const SkeletonDashboard = () => (
  <div className="page-wrapper space-y-6">
    <div className="dcare-skeleton h-32 w-full rounded-2xl" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="dcare-card flex items-center gap-4">
          <div className="dcare-skeleton w-12 h-12 rounded-xl shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="dcare-skeleton h-6 w-16" />
            <div className="dcare-skeleton h-3 w-28" />
          </div>
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 dcare-card space-y-3">
        <div className="dcare-skeleton h-5 w-48" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="dcare-skeleton h-12 w-full" />
        ))}
      </div>
      <div className="dcare-card space-y-3">
        <div className="dcare-skeleton h-5 w-40" />
        <div className="dcare-skeleton h-16 w-full" />
        <div className="dcare-skeleton h-16 w-full" />
        <div className="dcare-skeleton h-24 w-full" />
      </div>
    </div>
  </div>
);

export const SkeletonTable = ({ rows = 5 }) => (
  <div className="p-4 space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="dcare-skeleton h-12 w-full" />
    ))}
  </div>
);

export const SkeletonRiskHub = () => (
  <div className="page-wrapper space-y-6">
    <div className="flex justify-between items-center pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="space-y-2">
        <div className="dcare-skeleton h-7 w-72" />
        <div className="dcare-skeleton h-3.5 w-96" />
      </div>
      <div className="flex gap-2">
        <div className="dcare-skeleton h-9 w-32" />
        <div className="dcare-skeleton h-9 w-36" />
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="dcare-card flex flex-col items-center py-8 gap-4">
        <div className="dcare-skeleton w-36 h-36 rounded-full" />
        <div className="dcare-skeleton h-4 w-48" />
      </div>
      <div className="lg:col-span-2 dcare-card grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="dcare-skeleton h-20" />
        ))}
      </div>
    </div>
    <div className="dcare-skeleton h-52 w-full rounded-2xl" />
  </div>
);

const AI_STEPS = [
  { text: 'Parsing PDF / OCR Document Streams', icon: FileSearch },
  { text: 'Reconciling Per-Document Consistency Matrix', icon: ShieldAlert },
  { text: 'Running XGBoost + Random Forest + Isolation Forest', icon: Cpu },
  { text: 'Computing Localized TreeSHAP Attributions', icon: Sparkles }
];

export const AiProcessingOverlay = ({ visible, title = 'DCARE AI Risk Engine Active' }) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!visible) {
      setStep(0);
      return;
    }
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % AI_STEPS.length);
    }, 900);
    return () => clearInterval(timer);
  }, [visible]);

  if (!visible) return null;

  const CurrentIcon = AI_STEPS[step].icon;

  return (
    <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div
        className="w-full max-w-md rounded-2xl p-7 text-center border shadow-2xl"
        style={{ backgroundColor: 'var(--bg-card-solid)', borderColor: 'var(--accent-border)' }}
      >
        <div className="relative w-24 h-24 mx-auto mb-5 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full animate-pulse-ring" style={{ border: '2px solid var(--accent-solid)' }} />
          <svg className="absolute inset-0 w-full h-full animate-orbit" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="42" fill="none" stroke="var(--accent-border)" strokeWidth="2" strokeDasharray="12 8" />
            <circle cx="48" cy="6" r="4" fill="var(--accent-solid)" />
          </svg>
          <div className="w-12 h-12 rounded-xl dcare-brand-badge flex items-center justify-center">
            <CurrentIcon size={24} className="text-white preserve-white animate-pulse" />
          </div>
        </div>

        <h3 className="font-heading font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
          {title}
        </h3>
        <p className="text-xs font-mono mt-1.5" style={{ color: 'var(--accent-text)' }}>
          {AI_STEPS[step].text}...
        </p>

        <div className="mt-5 flex justify-center gap-1.5">
          {AI_STEPS.map((_, idx) => (
            <span
              key={idx}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: idx === step ? '28px' : '8px',
                backgroundColor: idx <= step ? 'var(--accent-solid)' : 'var(--border-strong)'
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
