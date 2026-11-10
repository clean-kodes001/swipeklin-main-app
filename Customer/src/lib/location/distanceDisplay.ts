// Customer/src/lib/location/distanceDisplay.ts
// Display + freshness rules for the en-route distance row. THE INVARIANT: the
// kilometres rendered to a user are ALWAYS a Google Directions road distance.
// metersBetween() exists ONLY to decide when to re-request a route.

export const POSITION_TTL_MS = 90000;
export const ORIGIN_DRIFT_M = 75;
export const APPROACH_RANGE_M = 1000;
export const APPROACH_DRIFT_M = 20;
export const FINAL_RANGE_M = 100;
export const FINAL_DRIFT_M = 10;

export const originDriftThresholdM = (remainingKm: number | null): number => {
  if (!Number.isFinite(remainingKm as number)) return ORIGIN_DRIFT_M;
  const remainingM = (remainingKm as number) * 1000;
  if (remainingM <= FINAL_RANGE_M) return FINAL_DRIFT_M;
  if (remainingM <= APPROACH_RANGE_M) return APPROACH_DRIFT_M;
  return ORIGIN_DRIFT_M;
};

const EARTH_RADIUS_M = 6371000;

export const metersBetween = (
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

export const formatDistance = (km: number | null | undefined): string | null => {
  if (!Number.isFinite(km as number) || (km as number) < 0) return null;
  const k = km as number;
  const metres = Math.round((k * 1000) / 10) * 10;
  if (metres < 1000) return `${metres} m`;
  if (k < 9.95) return `${k.toFixed(1)} km`;
  return `${Math.round(k)} km`;
};

export interface CleanerOrigin {
  lat: number;
  lng: number;
  source: 'live' | 'match';
  isStale: boolean;
}

export const selectCleanerOrigin = ({
  cleanersLocation,
  activeCleaner,
  nowMs,
  serverOffsetMs = 0,
  ttlMs = POSITION_TTL_MS,
}: {
  cleanersLocation: any;
  activeCleaner: any;
  nowMs: number;
  serverOffsetMs?: number;
  ttlMs?: number;
}): CleanerOrigin | null => {
  const liveLat = cleanersLocation?.current_position?.lat;
  const liveLng = cleanersLocation?.current_position?.lng;

  const belongsToThisCleaner =
    activeCleaner?.user_id != null &&
    cleanersLocation?.id === activeCleaner.user_id;

  if (
    belongsToThisCleaner &&
    Number.isFinite(liveLat) &&
    Number.isFinite(liveLng)
  ) {
    const age =
      typeof cleanersLocation?.at === 'number'
        ? nowMs - cleanersLocation.at
        : Infinity;
    return {
      lat: liveLat,
      lng: liveLng,
      source: 'live',
      isStale: age > ttlMs,
    };
  }

  const matchLat = activeCleaner?.position?.lat;
  const matchLng = activeCleaner?.position?.lng;
  if (Number.isFinite(matchLat) && Number.isFinite(matchLng)) {
    const acceptedAt = Date.parse(activeCleaner?.created_at ?? '');
    const age = Number.isFinite(acceptedAt)
      ? nowMs + serverOffsetMs - acceptedAt
      : Infinity;
    return {
      lat: matchLat,
      lng: matchLng,
      source: 'match',
      isStale: age > ttlMs,
    };
  }

  return null;
};