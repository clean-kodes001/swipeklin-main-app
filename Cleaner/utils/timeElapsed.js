// Cleaner/utils/timeElapsed.js
/**
 * Return a short human phrase for how long ago `timestamp` was.
 *
 *   timeElapsed(Date.now() - 30_000)  → "just now"
 *   timeElapsed(Date.now() - 5 * 60_000) → "5m ago"
 *   timeElapsed(Date.now() - 3 * 3_600_000) → "3h ago"
 *   timeElapsed(Date.now() - 2 * 86_400_000) → "2d ago"
 */
export const timeElapsed = timestamp => {
  if (!timestamp) return '';
  const value = timestamp instanceof Date ? timestamp.getTime() : new Date(timestamp).getTime();
  if (!Number.isFinite(value)) return '';

  const diffMs = Date.now() - value;
  if (diffMs < 0) return 'just now';

  const sec = Math.floor(diffMs / 1000);
  if (sec < 45) return 'just now';
  if (sec < 90) return '1m ago';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
};

export default timeElapsed;