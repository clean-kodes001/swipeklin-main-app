// Customer/src/lib/profileGate.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Two-state model:
 *
 *  1. During a single app session, the sheet is allowed to appear once.
 *     After the user dismisses it (skip or complete), it does NOT
 *     re-open for the rest of this session.
 *
 *  2. Across sessions, if the user pressed "Remind me later", we honour
 *     a cooldown window stored in AsyncStorage. When the cooldown expires
 *     (default: 4 hours) the sheet appears again on next launch.
 *
 *  If the user never pressed "Remind me later" (i.e. killed the app while
 *  the sheet was up), the cooldown is NOT written — so the sheet appears
 *  again on the next launch. That matches "always show until I click
 *  remind me later".
 */

const KEY_SKIP_UNTIL = 'swipeklin.profilePrompt.skipUntil_';

/**
 * How long after "Remind me later" before the sheet becomes eligible
 * again. Change this constant to make it 1 day / 2 days / any interval.
 *
 * 4 hours is a good default for the current request — "few hours".
 * For "once a day" use 24 * 60 * 60 * 1000. For "every 2 days" use 48h.
 */
export const PROFILE_PROMPT_COOLDOWN_MS = 4 * 60 * 60 * 1000;

/**
 * Session-level latch. Reset on every cold start (module-level `let`).
 * Prevents the sheet from re-opening in the SAME launch after the user
 * dismisses it — without needing to touch AsyncStorage for that.
 */
let shownThisSession = false;

export function hasShownThisSession(): boolean {
  return shownThisSession;
}

export function markShownThisSession(): void {
  shownThisSession = true;
}

/** True when the cooldown from a previous "Remind me later" has expired. */
export async function shouldShowProfilePrompt(
  now: number = Date.now(),
): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(KEY_SKIP_UNTIL);
    if (!raw) return true; // no cooldown stored → eligible
    const until = Number(raw);
    if (!Number.isFinite(until)) return true;
    return now >= until;
  } catch {
    return true; // storage broken → err on the side of showing
  }
}

/**
 * Persist "remind me later". Writes a timestamp for the moment the user
 * is allowed to see the sheet again.
 */
export async function markSkippedForNow(
  now: number = Date.now(),
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      KEY_SKIP_UNTIL,
      String(now + PROFILE_PROMPT_COOLDOWN_MS),
    );
  } catch {
    // non-fatal
  }
}

/**
 * Clear the cooldown. Call after the user completes their profile, so a
 * future regression in `profile` (e.g. server reset) prompts immediately.
 */
export async function clearProfilePromptCooldown(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY_SKIP_UNTIL);
  } catch {
    // non-fatal
  }
}