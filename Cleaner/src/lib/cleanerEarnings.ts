// src/lib/cleanerEarnings.ts
import type { CleanerStatus } from '../domain/models/clean';

/** Cleaner.status values that mean the job was actually completed. */
export const CLEANER_PAYOUT_ELIGIBLE_STATUSES: CleanerStatus[] = [7, 10];

/**
 * Amount earned for THIS Cleaner assignment row.
 * A cancelled / declined / reassigned row must show $0 even if the parent
 * Clean was eventually completed by a different cleaner.
 */
export const getCleanerAmountEarned = (
  status: CleanerStatus | number,
  amountEarned: number | null | undefined,
): number => {
  if (!CLEANER_PAYOUT_ELIGIBLE_STATUSES.includes(status as CleanerStatus)) {
    return 0;
  }
  const amount = Number(amountEarned);
  return Number.isFinite(amount) ? amount : 0;
};