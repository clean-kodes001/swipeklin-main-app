// src/domain/constants/statuses.ts
import type { CleanStatus } from '../models/clean';

export const CLEAN_STATUS_LABEL: Record<CleanStatus | 'pending' | 'confirmed', string> = {
  searching: 'Searching',
  accepted: 'Accepted',
  arrived: 'Arrived',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
  confirmed: 'Confirmed',
};

export const CLEAN_STATUS_TONE: Record<
  CleanStatus | 'pending' | 'confirmed',
  'neutral' | 'info' | 'success' | 'warning' | 'danger'
> = {
  searching: 'info',
  accepted: 'info',
  arrived: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'danger',
  pending: 'neutral',
  confirmed: 'success',
};

// ── Numeric status (backend `clean.status`) → display metadata ────────────
// The reference app renders these from the raw int on every surface (History,
// Bookings, Home). The maps above cover the "logical" CleanStatus used by
// newer UI state; this map covers what the API actually returns.

export type CleanStatusTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger';

export interface CleanStatusMeta {
  labelKey: string;
  labelDefault: string;
  tone: CleanStatusTone;
}

export const CLEAN_STATUS_META: Record<number, CleanStatusMeta> = {
  0:  { labelKey: 'history.status.pending',           labelDefault: 'Pending',          tone: 'warning' },
  1:  { labelKey: 'history.status.active',            labelDefault: 'Active',           tone: 'info'    },
  2:  { labelKey: 'history.status.inactive',          labelDefault: 'Inactive',         tone: 'neutral' },
  3:  { labelKey: 'history.status.arrived',           labelDefault: 'Arrived',          tone: 'info'    },
  4:  { labelKey: 'history.status.started',           labelDefault: 'Started',          tone: 'warning' },
  5:  { labelKey: 'history.status.cancelled',         labelDefault: 'Cancelled',        tone: 'danger'  },
  6:  { labelKey: 'history.status.cancelled',         labelDefault: 'Cancelled',        tone: 'danger'  },
  7:  { labelKey: 'history.status.ended',             labelDefault: 'Ended',            tone: 'success' },
  8:  { labelKey: 'history.status.no_cleaner_found',  labelDefault: 'No Cleaner Found', tone: 'danger'  },
  9:  { labelKey: 'history.status.declined',          labelDefault: 'Declined',         tone: 'danger'  },
  10: { labelKey: 'history.status.ended',             labelDefault: 'Ended',            tone: 'success' },
  11: { labelKey: 'history.status.amended',           labelDefault: 'Amended',          tone: 'warning' },
  12: { labelKey: 'history.status.cancelled',         labelDefault: 'Cancelled',        tone: 'danger'  },
};

export const getCleanStatusMeta = (
  status: number | string | null | undefined,
): CleanStatusMeta => CLEAN_STATUS_META[Number(status ?? 0)] ?? CLEAN_STATUS_META[0];

// ── History list buckets ─────────────────────────────────────────────────
// "Completed" = clean ran to an end. "Cancelled" = any terminal-not-completed
// state. Everything else is still in flight (pending / active / arrived /
// started / amended).

export type HistoryBucket = 'completed' | 'cancelled' | 'in_flight';

export const getHistoryBucket = (
  status: number | string | null | undefined,
): HistoryBucket => {
  const s = Number(status ?? 0);
  if (s === 7 || s === 10) return 'completed';
  if ([2, 5, 6, 8, 9, 12].includes(s)) return 'cancelled';
  return 'in_flight';
};



// ── Booking list buckets ────────────────────────────────────────────────
// Bookings screen has a different taxonomy from History: it buckets by
// "is this clean still coming / done / dead". A pending clean is Upcoming;
// an arrived clean is Upcoming; a no-cleaner-found is Cancelled.

export type BookingBucket = 'upcoming' | 'completed' | 'cancelled';

export const getBookingBucket = (
  status: number | string | null | undefined,
): BookingBucket => {
  const s = Number(status ?? 0);
  if (s === 1 || s === 0) return 'upcoming';
  if (s === 3 || s === 4) return 'upcoming';
  if (s === 7 || s === 10) return 'completed';
  return 'cancelled'; // 2, 5, 6, 8, 9, 11, 12 — nothing is still coming
};