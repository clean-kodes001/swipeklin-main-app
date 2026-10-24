// src/lib/timeElapsed.ts
/**
 * Calculate and format elapsed time from a given start time.
 * Caller is responsible for ticking (pass a setInterval inside your own
 * useEffect — this function is pure and stateless).
 */
export const timeElapsed = (
  time: Date | string = new Date(),
  type: 'words' | null = null,
): string => {
  const startStamp = new Date(time).getTime();
  const newStamp = Date.now();
  let diff = Math.round((newStamp - startStamp) / 1000);
  if (diff < 0) diff = 0;

  const d = Math.floor(diff / (24 * 60 * 60)); diff -= d * 24 * 60 * 60;
  const h = Math.floor(diff / (60 * 60)); diff -= h * 60 * 60;
  const m = Math.floor(diff / 60); diff -= m * 60;
  const s = diff;

  const human = (v: number, u: string) => {
    if (v === 0) return null;
    if (u === 'd') return `${v} day${v > 1 ? 's' : ''}`;
    if (u === 'h') return `${v} hr${v > 1 ? 's' : ''}`;
    if (u === 'm') return `${v} min${v > 1 ? 's' : ''}`;
    if (u === 's') return `${v} sec${v > 1 ? 's' : ''}`;
    return null;
  };

  const timer = (v: number) => {
    if (v < 1) return null;
    if (v < 10) return `0${v}`;
    return `${v}`;
  };

  if (type === 'words') {
    return [
      human(d, 'd'),
      human(h, 'h'),
      human(m, 'm'),
      human(s, 's') || '',
    ]
      .filter(Boolean)
      .join(' : ')
      .trim();
  }

  return [
    timer(d) ? `${timer(d)} :` : '',
    timer(h) || '00',
    ':',
    timer(m) || '00',
    ':',
    timer(s) || '00',
  ]
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
};