// Cleaner/utils/dateOnly.js
/**
 * "Date-only" helpers — parse and emit `YYYY-MM-DD` without timezone drift.
 *
 * The bug these exist to prevent: `new Date('2024-01-15')` parses as UTC
 * midnight, so in North America (behind UTC) it reads back as Jan 14. That
 * one-day shift broke DOB fields and history dates across every timezone
 * west of UTC. These helpers stay in the LOCAL calendar date always.
 */

const pad2 = n => String(n).padStart(2, '0');

/**
 * Return a Date whose LOCAL year/month/day match the input.
 * Accepts 'YYYY-MM-DD', ISO datetime, Date, null, '', or a bad value.
 * Returns null when the input is empty/unparseable.
 */
export const parseDateOnly = value => {
  if (value == null || value === '') return null;
  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null;
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  if (typeof value === 'string') {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (dateOnly) {
      const [, y, m, d] = dateOnly;
      const dt = new Date(Number(y), Number(m) - 1, Number(d));
      return isNaN(dt.getTime()) ? null : dt;
    }
    const fallback = new Date(value);
    if (isNaN(fallback.getTime())) return null;
    return new Date(
      fallback.getFullYear(),
      fallback.getMonth(),
      fallback.getDate(),
    );
  }
  return null;
};

/** Format a Date (or date-like value) as `YYYY-MM-DD`, or '' when empty. */
export const formatDateOnly = value => {
  const d = parseDateOnly(value);
  if (!d) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

/**
 * Parse an "HH:mm" or "HH:mm:ss" string into a Date anchored on today's
 * local date. Used by DatePicker's `mode="time"`.
 */
export const parseTimeOnly = value => {
  if (!value || typeof value !== 'string') return null;
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!match) return null;
  const [, hh, mm, ss] = match;
  const d = new Date();
  d.setHours(Number(hh), Number(mm), Number(ss ?? 0), 0);
  return d;
};

/** Format a Date as "HH:mm" (or "HH:mm:ss" if seconds != 0). */
export const formatTimeOnly = value => {
  if (!(value instanceof Date) || isNaN(value.getTime())) return '';
  const hh = pad2(value.getHours());
  const mm = pad2(value.getMinutes());
  const ss = value.getSeconds();
  return ss === 0 ? `${hh}:${mm}` : `${hh}:${mm}:${pad2(ss)}`;
};

export default { parseDateOnly, formatDateOnly, parseTimeOnly, formatTimeOnly };