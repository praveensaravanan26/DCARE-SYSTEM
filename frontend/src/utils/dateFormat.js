/**
 * Indian Standard Time (IST / Asia/Kolkata) & Indian Rupee (₹ / en-IN) Formatters
 * Consistent DD-MM-YYYY dates, IST timestamps, and ₹ lakh/crore currency formatting
 * across all lists, forms, details, risk evidence, and audit logs.
 */

export const IST_TIMEZONE = 'Asia/Kolkata';
export const IN_LOCALE = 'en-IN';

const ISO_DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{1,2}))?)?/;
const DISPLAY_PATTERN = /^(\d{2})-(\d{2})-(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{1,2}))?)?/;
const EMBEDDED_ISO = /(?<![\w-])(\d{4})-(\d{2})-(\d{2})(?![\w-])/g;
const EMBEDDED_USD = /\$([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]+)?|[0-9]+(?:\.[0-9]+)?)/g;
const TYPED_DATE = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{2}|\d{4})$/;
const DAY_MS = 86400000;

const pad = (v) => String(v ?? 0).padStart(2, '0');

const istPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23'
});

function dateToIstParts(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const parts = {};
  for (const p of istPartsFormatter.formatToParts(date)) {
    if (p.type !== 'literal') parts[p.type] = p.value;
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: pad(parts.hour === '24' ? '00' : parts.hour),
    minute: pad(parts.minute),
    second: pad(parts.second),
    hasTime: true
  };
}

/** Returns today's date in IST as ISO YYYY-MM-DD (e.g. 2026-12-29). */
export function todayIstIso() {
  const p = dateToIstParts(new Date());
  return p ? `${p.year}-${p.month}-${p.day}` : '';
}

/** Converts any timestamp or ISO date into its IST calendar date (YYYY-MM-DD). */
export function toIstIsoDate(value) {
  if (!value) return '';
  const p = getDateParts(value);
  return p ? `${p.year}-${p.month}-${p.day}` : '';
}

export function getDateParts(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return dateToIstParts(value);
  }
  const str = String(value).trim();

  // Keep pure date strings (YYYY-MM-DD) as calendar dates without timezone shifting
  const dateOnly = str.match(ISO_DATE_ONLY);
  if (dateOnly) {
    return {
      year: dateOnly[1],
      month: dateOnly[2],
      day: dateOnly[3],
      hour: '00',
      minute: '00',
      second: '00',
      hasTime: false
    };
  }

  // Convert ISO timestamps with timezone (Z or +/-HH:MM) explicitly into Asia/Kolkata (IST)
  if (str.includes('T') && (str.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(str))) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return dateToIstParts(parsed);
    }
  }

  const iso = str.match(ISO_PATTERN);
  const disp = iso ? null : str.match(DISPLAY_PATTERN);
  const m = iso || disp;
  if (!m) return null;
  const [year, month, day] = iso ? [m[1], m[2], m[3]] : [m[3], m[2], m[1]];
  return {
    year,
    month,
    day,
    hour: pad(m[4]),
    minute: m[5] || '00',
    second: pad(m[6]),
    hasTime: Boolean(m[4])
  };
}

/** Formats any date/ISO timestamp in IST as DD-MM-YYYY (e.g. 10-08-2026). */
export function formatDate(value, fallback = '—') {
  if (value === null || value === undefined || value === '') return fallback;
  const p = getDateParts(value);
  if (!p) return String(value);
  return `${p.day}-${p.month}-${p.year}`;
}

/** Formats any datetime in Indian Standard Time as DD-MM-YYYY, hh:mm AM/PM IST. */
export function formatDateTime(value, { seconds = false, hour12 = true, showTz = true, fallback = '—' } = {}) {
  if (value === null || value === undefined || value === '') return fallback;
  const p = getDateParts(value);
  if (!p) return String(value);
  const d = `${p.day}-${p.month}-${p.year}`;
  if (!p.hasTime) return d;

  const tz = showTz ? ' IST' : '';
  if (!hour12) {
    return `${d}, ${p.hour}:${p.minute}${seconds ? `:${p.second}` : ''}${tz}`;
  }
  const h24 = Number(p.hour);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = pad(h24 % 12 === 0 ? 12 : h24 % 12);
  return `${d}, ${h12}:${p.minute}${seconds ? `:${p.second}` : ''} ${period}${tz}`;
}

/** Compact relative timestamp ("just now", "5m ago", "2h ago", "3d ago"). */
export function prettyDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffSec < 0) return formatDate(date);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / (DAY_MS / 1000));
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return formatDate(date);
}

/** Rewrites ISO YYYY-MM-DD dates inside descriptions to DD-MM-YYYY. */
export function formatDatesInText(text) {
  if (!text) return text;
  return String(text).replace(EMBEDDED_ISO, (_, y, m, d) => `${d}-${m}-${y}`);
}

/** Rewrites legacy $ amounts inside text strings to Indian Rupees (₹, en-IN grouping). */
export function formatCurrencyInText(text) {
  if (!text) return text;
  return String(text).replace(EMBEDDED_USD, (_, rawNum) => {
    const num = Number(rawNum.replace(/,/g, ''));
    if (!Number.isFinite(num)) return `₹${rawNum}`;
    const hasDecimals = rawNum.includes('.');
    return `₹${num.toLocaleString(IN_LOCALE, {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2
    })}`;
  });
}

/** Formats both embedded dates (DD-MM-YYYY) and currency symbols (₹) inside descriptions. */
export function formatDisplayText(text) {
  if (!text) return text;
  return formatCurrencyInText(formatDatesInText(text));
}

/** Parses typed DD-MM-YYYY / DD/MM/YYYY / DD.MM.YYYY into ISO YYYY-MM-DD. */
export function parseDisplayToIso(text) {
  const s = String(text ?? '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(TYPED_DATE);
  if (!m) return '';
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3].length === 2 ? `20${m[3]}` : m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return '';
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Formats currency in Indian Rupees (₹) with Indian lakh/crore grouping (en-IN). */
export function formatCurrency(value, fallback = '—') {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return `₹${num.toLocaleString(IN_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Converts backend enum strings like ENHANCED_REVIEW into "Enhanced Review". */
export function formatEnumLabel(value) {
  if (!value) return '—';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
