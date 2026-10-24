// src/hooks/useCountdownTimer.ts
import { useCallback, useEffect, useRef, useState } from 'react';

interface UseCountdownTimerOptions {
  /** ISO string or Date — the moment the countdown started. */
  startTime: string | Date | null | undefined;
  /** Total countdown duration in minutes. Defaults to 5. */
  durationMinutes?: number;
  /** Whether the timer is allowed to tick. Defaults to true. */
  enabled?: boolean;
  /** Fires once when the timer reaches 00:00. */
  onExpire?: () => void;
  /** Optional label used only in dev logs. */
  timerName?: string;
}

interface UseCountdownTimerResult {
  /** "05" .. "00" — always 2 digits */
  minutes: string;
  /** "59" .. "00" — always 2 digits */
  seconds: string;
  /** True once remaining hits 0 */
  isExpired: boolean;
  /** True while the timer is actively ticking */
  isRunning: boolean;
  /** Raw remaining time in ms */
  remainingMs: number;
  /** "MM:SS" */
  formatted: string;
}

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

const computeRemaining = (
  start: string | Date | null | undefined,
  durationMinutes: number,
): number => {
  if (!start) return durationMinutes * 60 * 1000;

  const now = Date.now();
  const startMs = new Date(start).getTime();
  if (isNaN(startMs)) return durationMinutes * 60 * 1000;

  const limitMs = durationMinutes * 60 * 1000;
  const elapsed = now - startMs;
  const remaining = limitMs - elapsed;

  // Clock skew: if the "start" is in the future, clamp to full duration.
  return clamp(remaining, 0, limitMs);
};

export const useCountdownTimer = ({
  startTime,
  durationMinutes = 5,
  enabled = true,
  onExpire,
  timerName = 'Timer',
}: UseCountdownTimerOptions): UseCountdownTimerResult => {
  const [remainingMs, setRemainingMs] = useState(() =>
    computeRemaining(startTime, durationMinutes),
  );
  const [isExpired, setIsExpired] = useState(
    () => computeRemaining(startTime, durationMinutes) === 0,
  );
  const [isRunning, setIsRunning] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onExpireRef = useRef(onExpire);
  const hasFiredExpireRef = useRef(false);
  const lastLoggedRef = useRef<{ enabled: boolean | null; start: string | null }>({
    enabled: null,
    start: null,
  });

  // Always keep the callback ref fresh without re-running the effect
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const calculate = useCallback(
    () => computeRemaining(startTime, durationMinutes),
    [startTime, durationMinutes],
  );

  useEffect(() => {
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    hasFiredExpireRef.current = false;

    if (!enabled || !startTime) {
      setIsRunning(false);
      setIsExpired(false);
      setRemainingMs(durationMinutes * 60 * 1000);
      return;
    }

    const startKey = typeof startTime === 'string' ? startTime : startTime.toISOString();

    if (
      __DEV__ &&
      (lastLoggedRef.current.enabled !== enabled ||
        lastLoggedRef.current.start !== startKey)
    ) {
      // eslint-disable-next-line no-console
      console.log(`🕐 [${timerName}] started`, {
        start: startKey,
        remainingSec: Math.floor(calculate() / 1000),
      });
      lastLoggedRef.current = { enabled, start: startKey };
    }

    const initial = calculate();
    setRemainingMs(initial);
    setIsExpired(initial === 0);

    if (initial === 0) {
      setIsRunning(false);
      if (onExpireRef.current && !hasFiredExpireRef.current) {
        hasFiredExpireRef.current = true;
        onExpireRef.current();
      }
      return;
    }

    setIsRunning(true);

    intervalRef.current = setInterval(() => {
      const next = calculate();
      setRemainingMs(next);

      if (next === 0) {
        setIsExpired(true);
        setIsRunning(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (onExpireRef.current && !hasFiredExpireRef.current) {
          hasFiredExpireRef.current = true;
          onExpireRef.current();
        }
      }
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [startTime, durationMinutes, enabled, calculate, timerName]);

  const minutes = String(Math.floor(remainingMs / 60000)).padStart(2, '0');
  const seconds = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, '0');

  return {
    minutes,
    seconds,
    isExpired,
    isRunning,
    remainingMs,
    formatted: `${minutes}:${seconds}`,
  };
};

export default useCountdownTimer;