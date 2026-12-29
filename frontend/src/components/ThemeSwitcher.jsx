import React, { useState, useRef, useEffect } from 'react';
import { Palette, Check, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeSwitcher = ({ compact = false }) => {
  const { theme, activeTheme, themes, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="dcare-btn-secondary py-1.5 px-3 text-[12.5px] rounded-lg flex items-center gap-2"
        title="Switch Theme"
        aria-label="Switch Theme"
      >
        {activeTheme.mode === 'light' ? (
          <Sun size={14} style={{ color: 'var(--text-primary)' }} />
        ) : (
          <Moon size={14} style={{ color: 'var(--text-primary)' }} />
        )}
        {!compact && <span className="hidden md:inline font-medium">{activeTheme.name}</span>}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-1.5 w-60 rounded-xl p-1.5 shadow-2xl z-50 border"
          style={{
            backgroundColor: 'var(--bg-card-solid)',
            borderColor: 'var(--border-strong)',
            animation: 'modalPopIn 0.16s cubic-bezier(0.16, 1, 0.3, 1) both'
          }}
        >
          <div className="px-2.5 py-1.5 flex items-center justify-between border-b mb-1" style={{ borderColor: 'var(--border-subtle)' }}>
            <span className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <Palette size={12} /> Theme
            </span>
          </div>

          <div className="space-y-0.5">
            {themes.map((t) => {
              const selected = t.id === theme;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors duration-100"
                  style={{
                    backgroundColor: selected ? 'var(--accent-soft)' : 'transparent'
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center border shrink-0"
                      style={{
                        backgroundColor: t.swatches[0],
                        borderColor: t.mode === 'light' ? '#D4D4D8' : '#3F3F46'
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: t.swatches[2] }}
                      />
                    </div>
                    <div>
                      <div className="text-[12.5px] font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
                        {t.name}
                      </div>
                      <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                        {t.tagline}
                      </div>
                    </div>
                  </div>
                  {selected && <Check size={14} style={{ color: 'var(--text-primary)' }} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
