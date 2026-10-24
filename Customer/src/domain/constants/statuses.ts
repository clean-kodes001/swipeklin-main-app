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