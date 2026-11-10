// Cleaner/utils/cleanerEarnings.js
/**
 * Statuses where a cleaner is eligible to receive the tip / earnings for
 * their assignment. Used by HistoryItem to decide whether to show the tip
 * badge and whether to display the earned amount (vs $0.00).
 *
 *   7  – Cleaner completed
 *   10 – User marked the clean complete
 */
export const CLEANER_PAYOUT_ELIGIBLE_STATUSES = [7, 10];

/**
 * Returns the amount a cleaner should see for a given assignment, based on
 * the CLEANER's OWN status (not the parent Clean's status).
 *
 *   If the cleaner's assignment is cancelled / reassigned / declined, the
 *   earnings are zero — even if the parent clean was later completed by
 *   another cleaner (BUG-1005).
 *
 * @param {number|undefined} cleanerStatus — clean.status from the Cleaner row
 * @param {number|string|undefined} cleanAmountEarned — item.amount_earned
 * @returns {number} — 0 when ineligible, else the numeric amount
 */
export const getCleanerAmountEarned = (cleanerStatus, cleanAmountEarned) => {
  const eligible = CLEANER_PAYOUT_ELIGIBLE_STATUSES.includes(cleanerStatus);
  if (!eligible) return 0;
  const amount = Number(cleanAmountEarned);
  return Number.isFinite(amount) ? amount : 0;
};