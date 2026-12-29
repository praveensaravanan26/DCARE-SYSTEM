import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 4200) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type, duration }]);
    if (duration > 0) {
      setTimeout(() => dismiss(id), duration);
    }
  }, [dismiss]);

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur ?? 5500),
    warning: (msg, dur) => addToast(msg, 'warning', dur),
    info: (msg, dur) => addToast(msg, 'info', dur),
  };

  const styleMap = {
    success: { icon: CheckCircle2, accent: 'border-emerald-500/40 text-emerald-400', bar: 'bg-emerald-500' },
    error: { icon: AlertCircle, accent: 'border-rose-500/40 text-rose-400', bar: 'bg-rose-500' },
    warning: { icon: AlertTriangle, accent: 'border-amber-500/40 text-amber-400', bar: 'bg-amber-500' },
    info: { icon: Info, accent: 'border-blue-500/40 text-blue-400', bar: 'bg-blue-500' },
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
        {toasts.map((t) => {
          const cfg = styleMap[t.type] || styleMap.info;
          const Icon = cfg.icon;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto relative overflow-hidden rounded-xl border p-3.5 shadow-2xl backdrop-blur-xl animate-toast-in ${cfg.accent}`}
              style={{ backgroundColor: 'var(--bg-card-solid)' }}
            >
              <div className="flex items-start gap-2.5">
                <Icon size={17} className="shrink-0 mt-0.5" />
                <div className="flex-1 text-xs font-medium leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {t.message}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="p-0.5 rounded opacity-60 hover:opacity-100 transition"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X size={14} />
                </button>
              </div>
              {t.duration > 0 && (
                <div
                  className={`absolute bottom-0 left-0 h-0.5 ${cfg.bar}`}
                  style={{ animation: `toastProgress ${t.duration}ms linear forwards` }}
                />
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
};
