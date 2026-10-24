// src/lib/distanceDisplay.ts
//
// The kilometres rendered to the user are ALWAYS a Google Directions road
// distance. metersBetween() below exists only to decide when to re-request
// a route — never format it for display.

export const POSITION_TTL_MS = 90_000;
export const ORIGIN_DRIFT_M = 75;
export const APPROACH_RANGE_M = 1000;
export const APPROACH_DRIFT_M = 20;
export const FINAL_RANGE_M = 100;
export const FINAL_DRIFT_M = 10;

export const originDriftThresholdM = (remainingKm: number | null): number => {
  if (remainingKm == null || !Number.isFinite(remainingKm)) return ORIGIN_DRIFT_M;
  const remainingM = remainingKm * 1000;
  if (remainingM <= FINAL_RANGE_M) return FINAL_DRIFT_M;
  if (remainingM <= APPROACH_RANGE_M) return APPROACH_DRIFT_M;
  return ORIGIN_DRIFT_M;
};

const EARTH_RADIUS_M = 6371000;

/** Great-circle metres. Throttling only — never display this value. */
export const metersBetween = (
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/**
 * Format a Directions road distance at a precision the data supports.
 *   0   -> '0 m'
 *   340 -> '340 m'
 *   1520 -> '1.5 km'
 *   12700 -> '13 km'
 */
export const formatDistance = (km: number | null | undefined): string | null => {
  if (km == null || !Number.isFinite(km) || km < 0) return null;
  const metres = Math.round((km * 1000) / 10) * 10;
  if (metres < 1000) return `${metres} m`;
  if (km < 9.95) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
};