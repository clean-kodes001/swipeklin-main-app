// Cleaner/components/Dashboard/ActiveCleanWrapper.jsx
import React, { useEffect, useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';

import CleanDetails from './CleanDetails';
import { evaluateFix } from '../../utils/locationFilter';
import { updateStatus } from '../../store/actions/dashboard/updateStatus';
import { postLocationSample } from '../../store/actions/dashboard/postLocationSample';
import {
  setLivePosition,
  setPermissionState,
} from '../../store/reducer/userSlice';

const ENROUTE_PUSH_MS = 10000;
export const MONITORED_STATUSES = [3, 4];
const DEFAULT_SAMPLE_INTERVAL_MS = 60000;

const ActiveCleanWrapper = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const [location, setLocation] = useState(null);
  const [rejectMessage] = useState(null); // kept for CleanDetails prop parity

  const lastFixRef = useRef({ lat: null, lng: null, time: 0, rejects: 0 });
  const lastPushRef = useRef(0);
  const lastSampleRef = useRef(0);

  const acceptedCleanRequest = useSelector(s => s.user.acceptedCleanRequest);
  const monitoringConfig = useSelector(s => s.user.monitoringConfig);

  const statusRef = useRef(null);
  const cleanerIdRef = useRef(null);
  useEffect(() => {
    statusRef.current = acceptedCleanRequest?.status ?? null;
    cleanerIdRef.current = acceptedCleanRequest?.id ?? null;
  }, [acceptedCleanRequest?.status, acceptedCleanRequest?.id]);

  const monitoringEnabledRef = useRef(true);
  const sampleIntervalRef = useRef(DEFAULT_SAMPLE_INTERVAL_MS);
  useEffect(() => {
    monitoringEnabledRef.current = monitoringConfig?.enabled !== false;
    sampleIntervalRef.current = monitoringConfig?.sample_interval_seconds
      ? monitoringConfig.sample_interval_seconds * 1000
      : DEFAULT_SAMPLE_INTERVAL_MS;
  }, [monitoringConfig?.enabled, monitoringConfig?.sample_interval_seconds]);

  const isMonitored = status => MONITORED_STATUSES.includes(status);

  /* ── Permissions ─────────────────────────────────────────── */
  const requestLocationPermission = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  }, []);

  /* ── One-shot fix ────────────────────────────────────────── */
  const getLocation = useCallback(async () => {
    try {
      const granted = await requestLocationPermission();
      dispatch(setPermissionState(granted ? 'granted' : 'denied'));
      if (!granted) return;

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
    } catch {
      // swallow — watchPosition / AppState resume will retry
    }
  }, [requestLocationPermission, dispatch]);

  useEffect(() => {
    getLocation();
  }, [getLocation]);

  /* ── Sample sender ───────────────────────────────────────── */
  const sendSample = useCallback(
    (coords, source) => {
      if (!monitoringEnabledRef.current) return;
      if (!isMonitored(statusRef.current)) return;
      if (!cleanerIdRef.current) return;
      dispatch(
        (postLocationSample as any)({
          id: cleanerIdRef.current,
          lat: coords?.lat ?? null,
          lng: coords?.lng ?? null,
          accuracy_m:
            coords?.accuracy != null ? Math.round(coords.accuracy) : null,
          source,
        }),
      );
    },
    [dispatch],
  );

  /* ── Continuous watch ────────────────────────────────────── */
  useEffect(() => {
    let subscription = null;
    let cancelled = false;

    const start = async () => {
      if (!location?.latitude || !location?.longitude) return;

      // expo-location requires foreground permission even to watch.
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') return;

      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10, // meters
          timeInterval: 10000,  // ms — expo requires this for Android
        },
        position => {
          const {
            accept,
            reason,
            position: smoothed,
            nextState,
          } = evaluateFix(position.coords, lastFixRef.current);
          lastFixRef.current = nextState;

          if (!accept) {
            console.log(`🚫 Rejected GPS fix (${reason})`);
            return;
          }

          setLocation({ latitude: smoothed.lat, longitude: smoothed.lng });
          dispatch(
            setLivePosition({
              lat: smoothed.lat,
              lng: smoothed.lng,
              accuracy: smoothed.accuracy,
              at: Date.now(),
            }),
          );

          const now = Date.now();
          const currentStatus = statusRef.current;

          // En-route push (status 1)
          if (
            currentStatus === 1 &&
            now - lastPushRef.current >= ENROUTE_PUSH_MS
          ) {
            lastPushRef.current = now;
            dispatch(
              (updateStatus as any)({
                data: {
                  online: 1,
                  current_position: {
                    lat: smoothed.lat,
                    lng: smoothed.lng,
                  },
                },
              }),
            );
          }

          // Heartbeat sample (statuses 3 / 4)
          if (
            isMonitored(currentStatus) &&
            now - lastSampleRef.current >= sampleIntervalRef.current
          ) {
            lastSampleRef.current = now;
            sendSample(smoothed, 'heartbeat');
          }
        },
      );

      if (cancelled && subscription) {
        subscription.remove();
        subscription = null;
      }
    };

    start();

    return () => {
      cancelled = true;
      if (subscription) {
        subscription.remove();
        subscription = null;
      }
    };
  }, [location?.latitude, location?.longitude, dispatch, sendSample]);

  /* ── Foreground resume sample ────────────────────────────── */
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async next => {
      if (next !== 'active') return;
      if (!monitoringEnabledRef.current) return;
      if (!isMonitored(statusRef.current)) return;

      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          dispatch(setPermissionState('denied'));
          sendSample(null, 'permission_lost');
          return;
        }

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        dispatch(setPermissionState('granted'));
        lastSampleRef.current = Date.now();
        sendSample(
          {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          },
          'foreground',
        );
      } catch (err) {
        // A thrown permission error is the only portable signal expo-location
        // gives us here (no `code === 1` like the old RN geolocation API).
        const msg = String(err?.message ?? '').toLowerCase();
        if (msg.includes('permission') || msg.includes('denied')) {
          dispatch(setPermissionState('denied'));
          sendSample(null, 'permission_lost');
        } 
      }
    });

    return () => subscription.remove();
  }, [dispatch, sendSample]);

  return (
    <CleanDetails
      latitude={location?.latitude}
      longitude={location?.longitude}
      rejectMessage={rejectMessage}
    />
  );
};

export default ActiveCleanWrapper;