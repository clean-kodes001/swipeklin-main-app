// src/domain/constants/statuses.ts
import type { CleanerStatus } from '../models/clean';

export const CLEANER_STATUS_LABEL: Record<CleanerStatus, string> = {
  0: 'Pending',
  1: 'Accepted',
  2: 'Rejected',
  3: 'Arrived',
  4: 'Cleaning',
  5: 'Cancelled',
  6: 'Cancelled',
  7: 'Completed',
  8: 'Expired',
  9: 'Declined',
  10: 'Completed',
  11: 'Amended',
  12: 'Cancelled',
};

export const CLEANER_STATUS_TONE: Record<
  CleanerStatus,
  'neutral' | 'info' | 'success' | 'warning' | 'danger'
> = {
  0: 'warning',
  1: 'info',
  2: 'danger',
  3: 'info',
  4: 'info',
  5: 'danger',
  6: 'danger',
  7: 'success',
  8: 'neutral',
  9: 'danger',
  10: 'success',
  11: 'info',
  12: 'danger',
};