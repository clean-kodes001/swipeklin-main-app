// src/lib/primaryCleaner.ts
/**
 * Resolve the "primary" cleaner for a booking, deterministically.
 *
 * Both the History list (`HistoryCard`) and the History details screen
 * (`HistoryDetailsScreen`) MUST use this — otherwise the two screens can
 * show different cleaners for the same booking (e.g. a reassigned job
 * where Dickson was matched first, declined, then Marissa completed it).
 *
 * The list and details endpoints ship DIFFERENT shapes:
 *   - History list: cleaner flattened to `item.cleaner` (or similar keys);
 *     `item.clean_cleaners` is usually empty/absent to keep payload light.
 *   - History details: `item.clean_cleaners` is fully populated, one row
 *     per cleaner with `status_time`, `user`, and `status`.
 *
 * Priority:
 *   1. If `clean_cleaners` has any rows WITH a `user`, use the shared
 *      scoring below — that's the "who actually did the work" answer.
 *   2. Otherwise fall back to the flattened fields the list endpoint sends:
 *        item.cleaner (user object)
 *        item.cleaner_user
 *        item.cleaner_info
 *      or bare strings:
 *        item.cleaner_name
 *        item.cleaner_full_name
 *   3. Nothing found → all-null result. Both screens hide the block.
 */
export interface PrimaryCleanerResult {
  /** Raw clean_cleaners entry (has .user, .status_time, .status, …) */
  cleanerRow: any | null;
  /** The `user` object for the cleaner (name, avatar, rating). */
  user: any | null;
  /** Full display name; empty string when unknown. */
  name: string;
  /** Avatar URL, if any. */
  avatar: string | null;
  /** Row status number, if any. */
  status: number | null;
  /** status_time object, if any. */
  statusTime: any | null;
}

const EMPTY: PrimaryCleanerResult = {
  cleanerRow: null,
  user: null,
  name: '',
  avatar: null,
  status: null,
  statusTime: null,
};

const statusTimeScore = (row: any): number => {
  const st = row?.status_time ?? {};
  if (st?.t7) return 5;
  if (st?.t4) return 4;
  if (st?.t3) return 3;
  if (st?.t1) return 2;
  return 1;
};

const nameFromUser = (user: any): string => {
  if (!user) return '';
  return (
    `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() ||
    user.name ||
    user.full_name ||
    ''
  );
};

export function resolvePrimaryCleaner(item: any): PrimaryCleanerResult {
  if (!item) return EMPTY;

  // ── 1. Prefer clean_cleaners when populated ─────────────────────────
  const list: any[] = Array.isArray(item.clean_cleaners)
    ? item.clean_cleaners
    : [];

  // Only use the array if at least one row actually has a `user`.
  // Some list endpoints send `clean_cleaners: []` or skeleton rows.
  const hasUserRows = list.some((row) => !!row?.user);
  if (hasUserRows) {
    let bestIndex = -1;
    let bestScore = -1;
    for (let i = 0; i < list.length; i++) {
      if (!list[i]?.user) continue;
      const s = statusTimeScore(list[i]);
      if (s >= bestScore) {
        bestScore = s;
        bestIndex = i;
      }
    }
    const row = list[bestIndex] ?? null;
    const user = row?.user ?? null;
    return {
      cleanerRow: row,
      user,
      name: nameFromUser(user),
      avatar: user?.avatar ?? user?.image ?? user?.avatar_url ?? null,
      status: row?.status ?? null,
      statusTime: row?.status_time ?? null,
    };
  }

  // ── 2. Fall back to the flattened fields the list endpoint sends ────
  const flatUser =
    item.cleaner_user ??
    item.cleaner_info ??
    (item.cleaner && typeof item.cleaner === 'object' ? item.cleaner : null);

  if (flatUser) {
    return {
      cleanerRow: null,
      user: flatUser,
      name: nameFromUser(flatUser),
      avatar:
        flatUser?.avatar ??
        flatUser?.image ??
        flatUser?.avatar_url ??
        null,
      status: null,
      statusTime: null,
    };
  }

  // Some list endpoints flatten to a bare name string instead of a user.
  const flatName =
    (typeof item.cleaner === 'string' && item.cleaner) ||
    item.cleaner_name ||
    item.cleaner_full_name ||
    '';

  if (flatName) {
    return {
      cleanerRow: null,
      user: null,
      name: String(flatName),
      avatar: item.cleaner_avatar ?? null,
      status: null,
      statusTime: null,
    };
  }

  // ── 3. Nothing to show ────────────────────────────────────────────
  return EMPTY;
}