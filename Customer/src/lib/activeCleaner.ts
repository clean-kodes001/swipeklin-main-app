// Customer/src/lib/activeCleaner.ts
// Mirrors the reference app's utils/activeCleaner.js. A cleaner who accepted then
// cancelled has status 5 (or another non-worker status) and must be ignored, so the
// map/bottom-sheet revert to "searching" instead of showing a stale cleaner.
export const WORKER_STATUSES = [1, 3, 4, 7, 10, 11] as const;

export type WorkerStatus = typeof WORKER_STATUSES[number];

export const isWorkerStatus = (status: unknown): boolean =>
  WORKER_STATUSES.includes(Number(status) as WorkerStatus);

export const getActiveCleaner = (clean: any): any | null =>
  clean?.clean_cleaners?.find((c: any) => isWorkerStatus(c?.status)) ?? null;

export const hasActiveCleaner = (clean: any): boolean =>
  getActiveCleaner(clean) != null;

export const getActiveCleaners = (clean: any): any[] =>
  (clean?.clean_cleaners ?? []).filter((c: any) => isWorkerStatus(c?.status));