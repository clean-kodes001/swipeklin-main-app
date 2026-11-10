// Customer/src/lib/format.ts

const ISO_CURRENCY_RE = /^[A-Z]{3}$/;

/* ─────────────────────────── Dates ─────────────────────────── */

// A calendar day (a booking date) has no time and no timezone. `new Date('YYYY-MM-DD')`
// is parsed as UTC midnight, and every renderer here reads local getters, so a plain
// round trip moves the day at negative UTC offsets. parseDateOnly/formatDateOnly are
// exact inverses — the only place crossing that boundary is allowed to happen.
const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

export const parseDateOnly = (value: string | Date | null | undefined): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const str = String(value);
  if (DATE_ONLY_RE.test(str)) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDateOnly = (value: string | Date | null | undefined): string => {
  const d = parseDateOnly(value);
  if (!d) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Combine a YYYY-MM-DD date with an HH:mm time into a Date.
 * Defaults to 13:00 (1 PM) when `timeStr` is missing — matches the reference app.
 * Returns an invalid Date if `dateStr` is unparseable.
 */
export const combineDateAndTime = (dateStr: string, timeStr?: string): Date => {
  const base = parseDateOnly(dateStr);
  const date = base ?? new Date(dateStr);
  if (Number.isNaN(date.getTime())) return date;

  let hours = 13;
  let minutes = 0;
  if (timeStr) {
    const [hRaw, mRaw] = timeStr.split(':');
    const h = Number(hRaw);
    const m = Number(mRaw);
    if (Number.isFinite(h) && Number.isFinite(m)) {
      hours = h;
      minutes = m;
    }
  }
  date.setHours(hours, minutes, 0, 0);
  return date;
};

/* ─────────────────────────── Currency ─────────────────────────── */

export function safeCurrencyCode(input: unknown, fallback = 'CAD'): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim().toUpperCase();
  if (ISO_CURRENCY_RE.test(trimmed)) return trimmed;
  const match = trimmed.match(/\b([A-Z]{3})\b/);
  const code = match ? match[1] : fallback;
  if (__DEV__ && input && code !== trimmed) {
    // eslint-disable-next-line no-console
    console.warn('[safeCurrencyCode] sanitized:', { received: input, used: code });
  }
  return code;
}

export const formatCurrency = (
  amount: number,
  currency: string = 'CAD',
  locale = 'en-CA',
): string => {
  const code = safeCurrencyCode(currency);
  const value = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: code }).format(value);
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
};

// Reference app renders "CAD $ 24.75" consistently across every price row.
// Use this when the surrounding screen also shows that style.
export const formatMoney = (amount: number, currency = 'CAD $'): string => {
  const value = Number.isFinite(amount) ? amount : 0;
  const cur = (currency || '').trim() || 'CAD $';
  return `${cur} ${value.toFixed(2)}`;
};

/* ─────────────────────────── Display dates ─────────────────────────── */

const toDate = (input: string | number | Date | null | undefined): Date | null => {
  if (input == null || input === '') return null;
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDateTime = (input: string | number | Date | null | undefined): string => {
  const d = toDate(input);
  if (!d) return '';
  return d.toLocaleString('en-CA', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
};

export const formatDate = (input: string | number | Date | null | undefined): string => {
  const d = toDate(input);
  if (!d) return '';
  return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const formatTime = (input: string | number | Date | null | undefined): string => {
  const d = toDate(input);
  if (!d) return '';
  return d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' });
};