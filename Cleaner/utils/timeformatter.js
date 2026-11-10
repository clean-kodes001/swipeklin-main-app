// Cleaner/utils/timeformatter.js
/**
 * Human-readable time formatting. Used everywhere: History, Home, timers,
 * customer match times, cancellation messages.
 *
 * `timeformatter(value, mode)` where mode is optional:
 *   - default  → "Mon, Jan 15, 2024 3:45 PM"
 *   - 'time_only' → "3:45 PM"
 *   - 'time24'    → "15:45"
 *   - 'date_only' → "Mon, Jan 15, 2024"
 */
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const pad2 = n => String(n).padStart(2, '0');

const format12h = date => {
  let h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${pad2(m)} ${ampm}`;
};

const timeformatter = (value, mode) => {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return typeof value === 'string' ? value : '';

  const dayName = DAYS_SHORT[date.getDay()];
  const monthName = MONTHS_SHORT[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();

  if (mode === 'time_only') return format12h(date);
  if (mode === 'time24') {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }
  if (mode === 'date_only') {
    return `${dayName}, ${monthName} ${day}, ${year}`;
  }

  return `${dayName}, ${monthName} ${day}, ${year} ${format12h(date)}`;
};

/** Format a duration in minutes → "2h 30m" / "45m". */
export const calcTime = (minutes, _seconds) => {
  if (minutes == null) return '—';
  const total = Number(minutes);
  if (!Number.isFinite(total) || total <= 0) return '—';
  const hours = Math.floor(total / 60);
  const mins = Math.round(total % 60);
  if (hours && mins) return `${hours}h ${mins}m`;
  if (hours) return `${hours}h`;
  return `${mins}m`;
};

/** Same as calcTime but with `est.` prefix when estimate. */
export const calcTimeEst = minutes => {
  const formatted = calcTime(minutes);
  return formatted === '—' ? formatted : `est. ${formatted}`;
};

/** Combine a time-of-day string with today's date. */
export const combineTimeAndDate = (date, time) => {
  if (!time) return '';
  const today = date ? new Date(date) : new Date();
  if (isNaN(today.getTime())) return time;
  const [h, m] = String(time).split(':').map(Number);
  today.setHours(h || 0, m || 0, 0, 0);
  return timeformatter(today);
};

export default timeformatter;