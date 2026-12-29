import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatDate, parseDisplayToIso, todayIstIso } from '../utils/dateFormat';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const pad = (n) => String(n).padStart(2, '0');
const toIso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

/**
 * Custom Production DatePicker (Zero ugly browser calendar popup):
 * - Day-first DD-MM-YYYY display & direct typing (DD-MM-YYYY / DD/MM/YYYY)
 * - Floating theme-matched Month/Year Calendar Popover with Today & Clear bar
 */
export const DateInput = ({
  value = '',
  onChange,
  placeholder = 'DD-MM-YYYY',
  required = false,
  showClear = false,
  id,
  size = 'md',
  className = ''
}) => {
  const [text, setText] = useState(value ? formatDate(value, '') : '');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const parsedSelected = useMemo(() => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [y, m, d] = value.split('-').map(Number);
    return { y, m: m - 1, d };
  }, [value]);

  const todayIso = todayIstIso();
  const [todayY, todayM] = todayIso.split('-').map(Number);

  const [viewYear, setViewYear] = useState(parsedSelected?.y ?? todayY);
  const [viewMonth, setViewMonth] = useState(parsedSelected?.m ?? (todayM - 1));

  useEffect(() => {
    setText(value ? formatDate(value, '') : '');
    if (parsedSelected) {
      setViewYear(parsedSelected.y);
      setViewMonth(parsedSelected.m);
    }
  }, [value]);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const commitText = (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      onChange?.('');
      return;
    }
    const iso = parseDisplayToIso(trimmed);
    if (iso) {
      setText(formatDate(iso, ''));
      onChange?.(iso);
    } else {
      setText(value ? formatDate(value, '') : '');
    }
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ y: py, m: pm, d, outside: true, iso: toIso(py, pm, d) });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ y: viewYear, m: viewMonth, d, outside: false, iso: toIso(viewYear, viewMonth, d) });
    }
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ y: ny, m: nm, d, outside: true, iso: toIso(ny, nm, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const pickDate = (iso) => {
    setText(formatDate(iso, ''));
    onChange?.(iso);
    setOpen(false);
  };

  const heightCls = size === 'sm' ? 'h-9 text-[13px]' : 'h-[38px] text-[13.5px]';

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          required={required}
          value={text}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => setText(e.target.value)}
          onBlur={(e) => commitText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitText(e.currentTarget.value);
              setOpen(false);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          className={`dcare-input pr-14 tabular-nums ${heightCls}`}
          style={open ? { borderColor: 'var(--accent-solid)', boxShadow: '0 0 0 3px var(--accent-soft)' } : undefined}
        />

        <div className="absolute right-2 flex items-center gap-0.5">
          {showClear && value && (
            <button
              type="button"
              onClick={() => {
                setText('');
                onChange?.('');
                setOpen(false);
              }}
              className="p-1 rounded-md transition hover:opacity-80"
              style={{ color: 'var(--text-muted)' }}
              title="Clear date"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="p-1 rounded-md transition"
            style={{ color: open ? 'var(--accent-text)' : 'var(--text-muted)' }}
            title="Open calendar"
          >
            <Calendar size={14} />
          </button>
        </div>
      </div>

      {open && (
        <div
          className="absolute left-0 mt-1.5 w-[276px] rounded-xl border p-3 shadow-2xl z-50"
          style={{
            backgroundColor: 'var(--bg-card-solid)',
            borderColor: 'var(--border-strong)',
            animation: 'modalPopIn 0.16s cubic-bezier(0.16, 1, 0.3, 1) both'
          }}
        >
          {/* Month & Year Navigation */}
          <div className="flex items-center justify-between mb-2.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg border transition"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              aria-label="Previous month"
            >
              <ChevronLeft size={14} />
            </button>

            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {MONTHS[viewMonth]}
              </span>
              <input
                type="number"
                value={viewYear}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  if (y >= 1990 && y <= 2100) setViewYear(y);
                }}
                className="w-14 text-center text-[12.5px] font-semibold rounded-md border py-0.5 tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)'
                }}
              />
            </div>

            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg border transition"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              aria-label="Next month"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-center text-[11px] font-semibold py-1" style={{ color: 'var(--text-muted)' }}>
                {wd}
              </div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-0.5">
            {calendarCells.map((cell) => {
              const isSelected = value === cell.iso;
              const isToday = todayIso === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => pickDate(cell.iso)}
                  className="h-8 w-full rounded-lg text-[12.5px] tabular-nums transition-all duration-100 flex items-center justify-center"
                  style={{
                    backgroundColor: isSelected ? 'var(--accent-solid)' : 'transparent',
                    color: isSelected
                      ? 'var(--on-accent)'
                      : cell.outside
                      ? 'var(--text-muted)'
                      : 'var(--text-primary)',
                    opacity: cell.outside && !isSelected ? 0.45 : 1,
                    fontWeight: isSelected || isToday ? 700 : 500,
                    border: isToday && !isSelected ? '1px solid var(--accent-solid)' : '1px solid transparent'
                  }}
                >
                  {cell.d}
                </button>
              );
            })}
          </div>

          {/* Footer Button Bar (Today | Clear) */}
          <div className="mt-2.5 pt-2 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => pickDate(todayIso)}
              className="text-[12px] font-semibold px-2.5 py-1 rounded-md transition"
              style={{ color: 'var(--accent-text)', backgroundColor: 'var(--accent-soft)' }}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                setText('');
                onChange?.('');
                setOpen(false);
              }}
              className="text-[12px] font-medium px-2.5 py-1 rounded-md transition"
              style={{ color: 'var(--text-muted)' }}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
