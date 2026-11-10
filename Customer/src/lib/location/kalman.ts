// Customer/src/lib/location/kalman.ts
// Ported from the old app. Currently used only by the Cleaner side. Kept here
// so the two apps share one smoothing implementation when we migrate.

export const MAX_ACCURACY_M = 100;
export const MAX_SPEED_MPS = 55;
export const MAX_GAP_S = 60;
export const PROCESS_NOISE_MPS = 3;
export const CONFIRMATIONS = 3;

const EARTH_RADIUS_M = 6371000;

const distanceMeters = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) **
      2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export interface KalmanState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  variance: number;
  time: number;
  rejects: number;
}

export interface KalmanFix {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface KalmanResult {
  accept: boolean;
  reason: string;
  position: { lat: number; lng: number; accuracy: number } | null;
  nextState: KalmanState;
}

export const evaluateFix = (
  coords: KalmanFix,
  state: KalmanState | null | undefined,
  nowMs: number = Date.now(),
): KalmanResult => {
  const prev: KalmanState = state ?? {
    lat: null,
    lng: null,
    accuracy: null,
    variance: 0,
    time: 0,
    rejects: 0,
  };

  if (
    !coords ||
    typeof coords.latitude !== 'number' ||
    typeof coords.longitude !== 'number'
  ) {
    return {
      accept: false,
      reason: 'invalid',
      position: null,
      nextState: prev,
    };
  }

  const lat = coords.latitude;
  const lng = coords.longitude;
  const acc =
    typeof coords.accuracy === 'number' && coords.accuracy > 0
      ? Math.max(coords.accuracy, 1)
      : MAX_ACCURACY_M;

  if (prev.lat == null || prev.lng == null) {
    return {
      accept: true,
      reason: 'bootstrap',
      position: { lat, lng, accuracy: acc },
      nextState: {
        lat,
        lng,
        accuracy: acc,
        variance: acc * acc,
        time: nowMs,
        rejects: 0,
      },
    };
  }

  const dist = distanceMeters(prev.lat, prev.lng, lat, lng);
  const dtSec = Math.max(nowMs - prev.time, 1) / 1000;
  const maxPlausible = MAX_SPEED_MPS * Math.min(dtSec, MAX_GAP_S);

  if (dist > maxPlausible) {
    const rejects = prev.rejects + 1;
    if (rejects < CONFIRMATIONS) {
      return {
        accept: false,
        reason: 'teleport',
        position: {
          lat: prev.lat,
          lng: prev.lng,
          accuracy: Math.sqrt(prev.variance),
        },
        nextState: { ...prev, rejects },
      };
    }
    return {
      accept: true,
      reason: 'confirmed_jump',
      position: { lat, lng, accuracy: acc },
      nextState: {
        lat,
        lng,
        accuracy: acc,
        variance: acc * acc,
        time: nowMs,
        rejects: 0,
      },
    };
  }

  const predictedVariance =
    prev.variance + dtSec * PROCESS_NOISE_MPS * PROCESS_NOISE_MPS;
  const K = predictedVariance / (predictedVariance + acc * acc);
  const sLat = prev.lat + K * (lat - prev.lat);
  const sLng = prev.lng + K * (lng - prev.lng);
  const variance = (1 - K) * predictedVariance;

  return {
    accept: true,
    reason: 'smoothed',
    position: { lat: sLat, lng: sLng, accuracy: acc },
    nextState: {
      lat: sLat,
      lng: sLng,
      accuracy: acc,
      variance,
      time: nowMs,
      rejects: 0,
    },
  };
};