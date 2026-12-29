import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

/**
 * Custom theme-aware dropdown select (replaces native OS <select> menus).
 * Supports keyboard navigation (ArrowUp/Down/Enter/Escape), optional dot color,
 * and crisp Vercel/YRP-style floating popover.
 */
export const CustomSelect = ({
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  id,
  className = '',
  size = 'md',
  disabled = false
}) => {
  const [open, setOpen] = useState(false);
  const [focusIdx, setFocusIdx] = useState(-1);
  const wrapRef = useRef(null);

  const normalized = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );
  const selected = normalized.find((o) => String(o.value) === String(value));

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (open) {
      const idx = normalized.findIndex((o) => String(o.value) === String(value));
      setFocusIdx(idx >= 0 ? idx : 0);
    }
  }, [open]);

  const selectOption = (opt) => {
    onChange?.(opt.value);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (focusIdx >= 0 && normalized[focusIdx]) {
        selectOption(normalized[focusIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setFocusIdx((i) => (i + 1) % normalized.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setFocusIdx((i) => (i - 1 + normalized.length) % normalized.length);
    }
  };

  const padClass = size === 'sm' ? 'h-9 px-3 text-[13px]' : 'h-[38px] px-3 text-[13.5px]';

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 rounded-lg border text-left transition-all duration-150 ${padClass} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        style={{
          backgroundColor: 'var(--bg-input)',
          borderColor: open ? 'var(--accent-solid)' : 'var(--border-card)',
          boxShadow: open ? '0 0 0 3px var(--accent-soft)' : 'none',
          color: selected ? 'var(--text-primary)' : 'var(--text-muted)'
        }}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selected?.dot && (
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: selected.dot }} />
          )}
          <span className="truncate font-medium">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          style={{ color: 'var(--text-muted)' }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 min-w-[180px] max-h-64 overflow-y-auto rounded-xl border p-1 shadow-xl z-50"
          style={{
            backgroundColor: 'var(--bg-card-solid)',
            borderColor: 'var(--border-strong)',
            animation: 'modalPopIn 0.16s cubic-bezier(0.16, 1, 0.3, 1) both'
          }}
        >
          {normalized.map((opt, idx) => {
            const isSelected = String(opt.value) === String(value);
            const isFocused = idx === focusIdx;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setFocusIdx(idx)}
                onClick={() => selectOption(opt)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] text-left transition-colors duration-100"
                style={{
                  backgroundColor: isSelected
                    ? 'var(--accent-soft)'
                    : isFocused
                    ? 'var(--bg-elevated)'
                    : 'transparent',
                  color: isSelected ? 'var(--accent-text)' : 'var(--text-primary)',
                  fontWeight: isSelected ? 600 : 400
                }}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  {opt.dot && (
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: opt.dot }} />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check size={14} className="shrink-0" style={{ color: 'var(--accent-text)' }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
