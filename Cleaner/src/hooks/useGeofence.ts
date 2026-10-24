// src/hooks/useGeofence.ts
import { useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';
import { getDistance } from 'geolib';
import type { RootState } from '../state/store';

/**
 * Used only until the server's thresholds arrive (they come back on
 * /authenticated and on every monitoring sample response). Same value
 * the older app hardcoded, so an unconfigured client behaves identically.
 */
export const DEFAULT_ARRIVAL_RADIUS_M = 50;

/**
 * Assumed accuracy when a fix reports none. Matches JobSiteBanner's constant
 * and the server's JobSiteMonitor::ASSUMED_ACCURACY_M — the coarsest reading
 * locationFilter will accept.
 */
export const ASSUMED_ACCURACY_M = 100;

/**
 * Once inside, the cleaner must drift this much FURTHER OUT before the gate
 * closes again — prevents Arrive from flickering when a fix hovers on the
 * boundary.
 */
export const HYSTERESIS_M = 25;

interface ServiceLocation {
  lat: number;
  lng: number;
}

interface UseGeofenceResult {
  /** Metres between live position and service location, or null if no fix. */
  distance: number | null;
  /** Lets callers tell "no fix yet" from "confirmed out of range". */
  hasFix: boolean;
  /** True when the cleaner is close enough to press Arrive. */
  isWithinRange: boolean;
  /** Reported accuracy of the last fix (metres), or null. */
  accuracy: number | null;
  /** Effective arrival radius in metres. */
  radius: number;
}

/**
 * Reads the SAME smoothed position ActiveCleanWrapper publishes to Redux
 * (state.user.livePosition). It deliberately does NOT open its own watcher —
 * the geofence must agree with the monitoring rule the backend applies.
 */
const useGeofence = (serviceLocation: ServiceLocation | null): UseGeofenceResult => {
  const live = useSelector((s: RootState) => s.user.livePosition);
  const radius = useSelector(
    (s: RootState) =>
      s.user.monitoringConfig?.arrival_radius_m ?? DEFAULT_ARRIVAL_RADIUS_M,
  );

  const distance = useMemo(() => {
    if (!live?.lat || !live?.lng) return null;
    if (!serviceLocation?.lat || !serviceLocation?.lng) return null;

    return getDistance(
      { latitude: live.lat, longitude: live.lng },
      { latitude: serviceLocation.lat, longitude: serviceLocation.lng },
    );
  }, [live?.lat, live?.lng, serviceLocation?.lat, serviceLocation?.lng]);

  // Accuracy-aware, exactly like JobSiteBanner and the server's JobSiteMonitor:
  // a fix reported 55m away with 20m of uncertainty is 35m at best.
  const wasWithinRef = useRef(false);

  const isWithinRange = useMemo(() => {
    if (distance === null) return false;
    const effective = distance - (live?.accuracy ?? ASSUMED_ACCURACY_M);
    const threshold = wasWithinRef.current ? radius + HYSTERESIS_M : radius;
    const within = effective <= threshold;
    wasWithinRef.current = within;
    return within;
  }, [distance, live?.accuracy, radius]);

  return {
    distance,
    hasFix: distance !== null,
    isWithinRange,
    accuracy: live?.accuracy ?? null,
    radius,
  };
};

export default useGeofence;