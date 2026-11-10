// Cleaner/utils/distanceDisplay.js
/**
 * Format a distance (in km) into a human-friendly string.
 * Used by CleanDetails to show the driving distance / ETA row.
 */
export const formatDistance = km => {
  if (km == null || !Number.isFinite(Number(km))) return '—';
  const value = Number(km);
  if (value < 1) {
    const metres = Math.round(value * 1000);
    return `${metres} m`;
  }
  if (value < 10) return `${value.toFixed(1)} km`;
  return `${Math.round(value)} km`;
};

/**
 * Return the minimum movement (in metres) before the driving-directions
 * origin should be recomputed. Tightens as the cleaner approaches, so the
 * final stretch updates smoothly but the bulk of a long route doesn't
 * recompute the polyline on every GPS tick.
 *
 *   > 5 km  → 500 m
 *   1-5 km  → 200 m
 *   < 1 km  → 50 m
 *   null    → 300 m (no distance yet)
 */
export const originDriftThresholdM = currentDistanceKm => {
  if (currentDistanceKm == null || !Number.isFinite(Number(currentDistanceKm))) {
    return 300;
  }
  const km = Number(currentDistanceKm);
  if (km > 5) return 500;
  if (km > 1) return 200;
  return 50;
};