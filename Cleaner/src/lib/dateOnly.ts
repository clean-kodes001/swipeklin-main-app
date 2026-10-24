// src/lib/dateOnly.ts
// A calendar day (a birthday, a booking date) has no time and no timezone.
// These functions are exact inverses so a round-trip is idempotent.

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TIME_ONLY = /^(\d{1,2}):(\d{2})$/;

const pad = (n: number): string => (n < 10 ? `0${n}` : `${n}`);
const valid = (d: Date | null): Date | null =>
  d && !isNaN(d.getTime()) ? d : null;

export const parseDateOnly = (value: string | Date | null | undefined): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return valid(value);

  const str = String(value);
  if (DATE_ONLY.test(str)) {
    const [year, month, day] = str.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return valid(new Date(str));
};

export const formatDateOnly = (value: string | Date | null | undefined): string => {
  const date = parseDateOnly(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const parseTimeOnly = (value: string | Date | null | undefined): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return valid(value);

  const str = String(value);
  const match = TIME_ONLY.exec(str);
  if (match) {
    const d = new Date();
    d.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return d;
  }
  return valid(new Date(str));
};