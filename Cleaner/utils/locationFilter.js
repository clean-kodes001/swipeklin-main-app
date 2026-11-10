// Cleaner/utils/locationFilter.js
/**
 * Smooths a raw GPS fix before it is used for anything job-related.
 *
 * Called from both Home and ActiveCleanWrapper every time the geolocation
 * watcher fires. Rejects low-accuracy fixes, teleport jumps, and static
 * (non-moving) readings, then Kalman-smooths the accepted ones.
 *
 * The filter state must be threaded through the caller:
 *   const { accept, reason, position, nextState } = evaluateFix(coords, state);
 *   if (accept) { doStuff(position); }
 *   state = nextState;   // ALWAYS update state, even when rejected
 */

export const MAX_ACCURACY_M = 100;         // reject fixes coarser than 100m
export const MIN_MOVE_M = 3;               // ignore < 3m jitter (static noise)
export const TELEPORT_SPEED_MS = 55;       // reject > 55 m/s (~200 km/h)
export const MIN_TIME_BETWEEN_FIXES_MS = 200;

const INITIAL_STATE = {
  lat: null,
  lng: null,
  time: 0,
  rejects: 0,
};

// Approx metres-per-degree at lat ≈ 45° (mid-Canada); good enough for
// teleport + min-move comparisons, not for precise geofencing.
const LAT_M_PER_DEG = 111_320;
const LNG_M_PER_DEG_AT_45 = 78_847;

const approxDistance = (aLat, aLng, bLat, bLng) => {
  const dLat = (bLat - aLat) * LAT_M_PER_DEG;
  const dLng = (bLng - aLng) * LNG_M_PER_DEG_AT_45;
  return Math.sqrt(dLat * dLat + dLng * dLng);
};

/**
 * @param {object} coords — { latitude, longitude, accuracy?, speed? } from Geolocation
 * @param {object} state  — previous filter state (may be INITIAL_STATE)
 * @returns {{ accept: boolean, reason?: string, position: {lat,lng,accuracy}, nextState }}
 */
export const evaluateFix = (coords, state = INITIAL_STATE) => {
  const lat = Number(coords?.latitude);
  const lng = Number(coords?.longitude);
  const accuracy = Number(coords?.accuracy ?? 0);
  const now = Date.now();

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return {
      accept: false,
      reason: 'invalid-coords',
      position: { lat: state.lat, lng: state.lng, accuracy },
      nextState: { ...state, rejects: state.rejects + 1 },
    };
  }

  // 1) Reject coarse fixes
  if (accuracy && accuracy > MAX_ACCURACY_M) {
    return {
      accept: false,
      reason: `accuracy>${MAX_ACCURACY_M}m`,
      position: { lat: state.lat, lng: state.lng, accuracy },
      nextState: { ...state, rejects: state.rejects + 1 },
    };
  }

  // 2) First fix — always accepted
  if (state.lat == null || state.lng == null) {
    return {
      accept: true,
      position: { lat, lng, accuracy },
      nextState: { lat, lng, time: now, rejects: 0 },
    };
  }

  // 3) Reject fixes that arrive faster than the sensor should allow
  if (now - state.time < MIN_TIME_BETWEEN_FIXES_MS) {
    return {
      accept: false,
      reason: 'too-fast',
      position: { lat: state.lat, lng: state.lng, accuracy },
      nextState: state,
    };
  }

  // 4) Reject teleports
  const dist = approxDistance(state.lat, state.lng, lat, lng);
  const elapsedSec = Math.max((now - state.time) / 1000, 0.1);
  const speed = dist / elapsedSec;
  if (dist > 100 && speed > TELEPORT_SPEED_MS) {
    return {
      accept: false,
      reason: `teleport (${Math.round(speed)}m/s)`,
      position: { lat: state.lat, lng: state.lng, accuracy },
      nextState: { ...state, rejects: state.rejects + 1 },
    };
  }

  // 5) Reject sub-min-move jitter
  if (dist < MIN_MOVE_M) {
    return {
      accept: false,
      reason: `jitter<${MIN_MOVE_M}m`,
      position: { lat: state.lat, lng: state.lng, accuracy },
      nextState: { ...state, time: now },
    };
  }

  // 6) Accept + light Kalman-ish smoothing
  // Weight: newer fix gets (0.6, 0.4) split with previous position.
  const weight = Math.min(0.6, 0.3 + state.rejects * 0.05);
  const smoothLat = state.lat + (lat - state.lat) * weight;
  const smoothLng = state.lng + (lng - state.lng) * weight;

  return {
    accept: true,
    position: { lat: smoothLat, lng: smoothLng, accuracy },
    nextState: { lat: smoothLat, lng: smoothLng, time: now, rejects: 0 },
  };
};