// Customer/src/lib/location/activeCleaner.ts
// Mirror of the backend's Cleaner::WORKER_STATUSES. A cleaner who accepted then
// cancelled (status 5) must be ignored, so the map / bottom sheet revert to
// "searching" instead of showing a stale cleaner.

export const WORKER_STATUSES = [1, 3, 4, 7, 10, 11];

export const getActiveCleaner = (clean: any): any | null =>
  clean?.clean_cleaners?.find((c: any) =>
    WORKER_STATUSES.includes(c?.status),
  ) ?? null;

export const hasActiveCleaner = (clean: any): boolean =>
  getActiveCleaner(clean) != null;