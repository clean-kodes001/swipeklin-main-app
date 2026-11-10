// Cleaner/components/Dashboard/Home.jsx
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
  Dimensions,
  Keyboard,
  Pressable,
  PermissionsAndroid,
  Alert,
  ActivityIndicator,
  Platform,
  AppState,
  Animated as RNAnimated,
  Easing,
} from 'react-native';
import ScreenContainer from '../../components/Shared/ScreenContainer';
import Geocoder from 'react-native-geocoding';
import axios from 'axios';
import Text from '../../components/Shared/Text';
import {useDispatch, useSelector} from 'react-redux';
import BottomSheet, {BottomSheetBackdrop} from '@gorhom/bottom-sheet';
import MapView, {Marker, MarkerAnimated, AnimatedRegion} from 'react-native-maps';
import Pusher from 'pusher-js/react-native';
import Echo from 'laravel-echo';
import pusherConfig from '../../pusher.json';
import Geolocation from '@react-native-community/geolocation';
import {getDistance} from 'geolib';
import {authenticated} from '../../store/actions/onboarding/authenticated';
import {useFocusEffect} from '@react-navigation/native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {Feather} from '@expo/vector-icons';
import Button from '../../components/Shared/Button';
import Online from '../../components/Buttons/Online';
import PulsingStatus from '../../components/Buttons/PulsingStatus';
import {changeStatus} from '../../store/actions/dashboard/changeStatus';
import Modal1 from '../../components/Modals/Modal1';
import timeformatter from '../../utils/timeformatter';
import {colors} from '../../config/colors';
import {
  logOut,
  resetCleanRequest,
  resetEndCleanRequest,
  setMyActiveClean,
  setMyCleanRequest,
  incrementMessageCount,
  setUserOnlineStatus,
  setLivePosition,
} from '../../store/reducer/userSlice';
import CleanDetails from './CleanDetails';
import {showToast} from '../../utils/showToast';
import locationConfig from '../../../googleLocation.json';
import {evaluateFix} from '../../utils/locationFilter';
import {getClean} from '../../store/actions/dashboard/getClean';
import {updateStatus} from '../../store/actions/dashboard/updateStatus';
import {useReducedMotion} from 'react-native-reanimated';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@theme';
import { useCleanerChatSocket } from '../../../lib/socket/useCleanerChatSocket';

const {width, height} = Dimensions.get('window');

// ── Theme palette ────────────────────────────────────────────────────────
// Every hard-coded colour used to live inline. Now every one of them flows
// through this helper, which reads the app's existing `useTheme()` hook and
// falls back gracefully when a token is missing.
const usePalette = () => {
  const {theme} = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceAlt: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    surfaceTint: c.primarySoft ?? (isDark ? '#1F2E44' : 'rgba(40,106,184,0.10)'),
    border: c.border ?? c.divider ?? (isDark ? '#2A2E45' : '#E4E4EA'),
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A94A2'),
    textInverse: c.textInverse ?? '#FFFFFF',
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    success: c.success ?? c.active ?? '#0CBC87',
    danger: c.danger ?? '#D6293E',
    shadow: isDark ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.12)',
    sheetHandle: c.border ?? (isDark ? '#2A2E45' : '#D0D5DD'),
    mapLoaderBg: c.surfaceMuted ?? (isDark ? '#15172A' : '#F5F6F8'),
  };
};

const PusherConstructor = Pusher?.Pusher ?? Pusher?.default ?? Pusher;
const pusherConfigForRuntime =
  Platform.OS === 'ios' && __DEV__
    ? {
        ...pusherConfig,
        restServer: 'http://localhost:8000',
        httpHost: 'localhost',
        authEndpoint: 'http://localhost:8000/api/broadcasting/auth',
        wsHost: 'localhost',
      }
    : pusherConfig;

const DARK_MAP_STYLE = [
  {elementType: 'geometry', stylers: [{color: '#242f3e'}]},
  {elementType: 'labels.text.fill', stylers: [{color: '#746855'}]},
  {elementType: 'labels.text.stroke', stylers: [{color: '#242f3e'}]},
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{color: '#d59563'}],
  },
  {featureType: 'poi', elementType: 'labels.text.fill', stylers: [{color: '#d59563'}]},
  {featureType: 'poi.park', elementType: 'geometry', stylers: [{color: '#263c3f'}]},
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{color: '#6b9a76'}],
  },
  {featureType: 'road', elementType: 'geometry', stylers: [{color: '#38414e'}]},
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{color: '#212a37'}],
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{color: '#9ca5b3'}],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{color: '#746855'}],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{color: '#1f2835'}],
  },
  {
    featureType: 'road.highway',
    elementType: 'labels.text.fill',
    stylers: [{color: '#f3d19c'}],
  },
  {featureType: 'transit', elementType: 'geometry', stylers: [{color: '#2f3948'}]},
  {
    featureType: 'transit.station',
    elementType: 'labels.text.fill',
    stylers: [{color: '#d59563'}],
  },
  {featureType: 'water', elementType: 'geometry', stylers: [{color: '#17263c'}]},
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{color: '#515c6d'}],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.stroke',
    stylers: [{color: '#17263c'}],
  },
];

// ── PulsingDot — 3-ring radar, brand-blue, driven by `progress` ─────────
const DOT_SIZE = 18;
const RING_SIZE = 64;
const RING_COUNT = 3;
const RING_DURATION = 2200;

const PulsingDot = ({heading = 0}) => {
  const progress = useMemo(() => new RNAnimated.Value(0), []);

  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.timing(progress, {
        toValue: 1,
        duration: RING_DURATION,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const rings = useMemo(() => {
    return Array.from({length: RING_COUNT}).map((_, i) => {
      const start = i / RING_COUNT;
      const points = [0, start, start + 0.15, start + 0.7, start + 1].map(v =>
        v > 1 ? v - 1 : v,
      );
      const sorted = points.map((p, idx) => [p, idx]).sort((a, b) => a[0] - b[0]);
      const inputRange = sorted.map(p => p[0]);
      const outputRange = sorted.map(([, idx]) => [0, 0.55, 0.25, 0, 0][idx]);

      return {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [
            0.25 + (i / RING_COUNT) * 0.25,
            1 + (i / RING_COUNT) * 0.25,
          ],
        }),
        opacity: progress.interpolate({inputRange, outputRange}),
      };
    });
  }, [progress]);

  return (
    <View
      style={{
        width: RING_SIZE,
        height: RING_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {rings.map((s, i) => (
        <RNAnimated.View
          key={i}
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: RING_SIZE,
            height: RING_SIZE,
            borderRadius: RING_SIZE / 2,
            borderWidth: 2,
            borderColor: '#286AB8',
            backgroundColor: 'rgba(40,106,184,0.12)',
            opacity: s.opacity,
            transform: [{scale: s.scale}],
          }}
        />
      ))}
      <View
        style={{
          width: DOT_SIZE,
          height: DOT_SIZE,
          borderRadius: DOT_SIZE / 2,
          backgroundColor: '#286AB8',
          borderWidth: 2.5,
          borderColor: '#FFFFFF',
          transform: [{rotate: `${heading}deg`}],
          shadowColor: '#286AB8',
          shadowOpacity: 0.5,
          shadowRadius: 4,
          shadowOffset: {width: 0, height: 0},
          elevation: 3,
        }}
      />
    </View>
  );
};

const Home = ({navigation}) => {
  const {t} = useTranslation();
  const palette = usePalette();
  Geocoder.init(locationConfig.APIkey);
  Geolocation.setRNConfiguration({
    skipPermissionRequests: false,
    authorizationLevel: 'whenInUse',
  });

  const dispatch = useDispatch();
  const isDark = palette.isDark;

  const [token, setToken] = useState();
  const [showModal, setShowModal] = useState(false);

  const bottomSheetRef = useRef();
  const getLocationRef = useRef(null);
  const getLocationInternalRef = useRef(null);

  const appState = useRef(AppState.currentState);
  const lastGetCleanCall = useRef(0);
  const lastUpdateStatusCall = useRef(0);
  const lastGeocodeData = useRef({lat: 0, lng: 0, time: 0});
  const lastFixRef = useRef({lat: null, lng: null, time: 0, rejects: 0});
  const GET_CLEAN_THROTTLE_MS = 2000;
  const UPDATE_STATUS_THROTTLE_MS = 30000;
  const ENROUTE_UPDATE_STATUS_THROTTLE_MS = 10000;

  const snapPoints = useMemo(() => [340], []);
  const handleSheetChanges = useCallback(index => {}, []);

  const userCleanRequest = useSelector(state => state.user.cleanRequest);
  const acceptedCleanRequest = useSelector(
    state => state.user.acceptedCleanRequest,
  );
  const enRouteRef = useRef(false);
  useEffect(() => {
    enRouteRef.current = acceptedCleanRequest?.status === 1;
  }, [acceptedCleanRequest?.status]);
  const {user, pending, pendingRating} = useSelector(state => state.user);

  const hasLiveJob = !!(userCleanRequest || acceptedCleanRequest);
  useFocusEffect(
    useCallback(() => {
      if (pendingRating) {
        navigation.navigate('rate', {id: pendingRating, status: 7});
      }
    }, [pendingRating, navigation]),
  );

  const [locationRetryCount, setLocationRetryCount] = useState(0);
  const MAX_LOCATION_RETRIES = 3;
  const locationRetryTimeoutRef = useRef(null);
  const hasTriggeredHardReset = useRef(false);

  const triggerGPSReset = useCallback(() => {
    if (watchID) Geolocation.clearWatch(watchID);
    Geolocation.getCurrentPosition(
      () => {
        hasTriggeredHardReset.current = false;
        setLocationRetryCount(0);
        getLocationRef.current?.();
      },
      () => getLocationRef.current?.(),
      {enableHighAccuracy: true, timeout: 10000, maximumAge: 0},
    );
  }, [watchID]);

  const requestLocationPermissionIos = async () =>
    new Promise(resolve => {
      const authPromise = new Promise(res =>
        Geolocation.requestAuthorization(
          () => res('granted'),
          () => res('denied'),
        ),
      );
      const timeoutPromise = new Promise(res =>
        setTimeout(() => res('granted'), 1000),
      );
      Promise.race([authPromise, timeoutPromise]).then(status => resolve(status));
    });

  const requestLocationPermission = useCallback(async () => {
    try {
      let granted;
      if (Platform.OS === 'ios') {
        granted = await requestLocationPermissionIos();
      } else {
        const hasPermission = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        if (hasPermission) granted = 'granted';
        else
          granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
              title: t('home.location_permission_title'),
              message: t('home.location_permission_message'),
              buttonNeutral: 'Ask Me Later',
              buttonNegative: t('common.cancel'),
              buttonPositive: t('common.ok'),
            },
          );
      }
      if (
        granted === PermissionsAndroid.RESULTS.GRANTED ||
        granted === 'granted'
      )
        return true;
      if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        showToast({type: 0, message: t('home.location_perm_denied_permanent')});
        return false;
      }
      showToast({type: 0, message: t('home.location_perm_denied')});
      return false;
    } catch {
      showToast({type: 0, message: t('home.location_perm_failed')});
      return false;
    }
  }, [t]);

  const [location, setLocation] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationAddress, setLocationAddress] = useState(false);
  const [watchID, setWatchID] = useState(null);
  const [rejectMessage, setRejectMessage] = useState(null);

  // ── Map / camera state ───────────────────────────────────────────────
  const [currentHeading, setCurrentHeading] = useState(0);
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const lastCameraMoveRef = useRef(0);
  // Whether the camera should keep following the device. Turns off when
  // the user pans/rotates/pinches the map manually, turns back on when
  // they tap the recenter button (below).
  const [autoFollow, setAutoFollow] = useState(true);
  const autoFollowRef = useRef(autoFollow);
  useEffect(() => {
    autoFollowRef.current = autoFollow;
  }, [autoFollow]);

  const dotRegion = useRef(
    new AnimatedRegion({
      latitude: 0,
      longitude: 0,
      latitudeDelta: 0,
      longitudeDelta: 0,
    }),
  ).current;

  const [rotateWithHeading, setRotateWithHeading] = useState(true);
  const rotateRef = useRef(rotateWithHeading);
  useEffect(() => {
    rotateRef.current = rotateWithHeading;
  }, [rotateWithHeading]);

  const locationAddressRef = useRef(locationAddress);
  useEffect(() => {
    locationAddressRef.current = locationAddress;
  }, [locationAddress]);

  const retryGetLocation = useCallback(
    retryCount => {
      if (retryCount >= MAX_LOCATION_RETRIES) {
        if (!hasTriggeredHardReset.current) {
          hasTriggeredHardReset.current = true;
          showToast({type: 1, message: t('home.gps_resetting')});
          triggerGPSReset();
          return;
        }
        setLoadingLocation(false);
        showToast({type: 0, message: t('home.location_error_unavailable')});
        hasTriggeredHardReset.current = false;
        return;
      }
      const delay = Math.pow(2, retryCount) * 1000;
      locationRetryTimeoutRef.current = setTimeout(() => {
        setLocationRetryCount(retryCount + 1);
        getLocationInternalRef.current?.(retryCount + 1);
      }, delay);
    },
    [triggerGPSReset, t],
  );

  const getLocationInternal = useCallback(
    async (retryCount = 0, useHighAccuracy = true) => {
      try {
        const hasPermission = await requestLocationPermission();
        if (!hasPermission) {
          setLoadingLocation(false);
          return;
        }
        Geolocation.getCurrentPosition(
          position => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            setLocation({
              latitude,
              longitude,
              latitudeDelta: 0,
              longitudeDelta: 0,
            });
            setLoadingLocation(false);
            setLocationRetryCount(0);

            dotRegion.setValue({
              latitude,
              longitude,
              latitudeDelta: 0,
              longitudeDelta: 0,
            });
          },
          error => {
            if (error.code === 1) {
              setLoadingLocation(false);
              showToast({type: 0, message: t('home.location_error_denied')});
            } else if (
              (error.code === 2 || error.code === 3) &&
              Platform.OS === 'android' &&
              useHighAccuracy
            ) {
              getLocationInternalRef.current?.(retryCount, false);
            } else {
              retryGetLocation(retryCount);
            }
          },
          {
            enableHighAccuracy: useHighAccuracy,
            timeout: useHighAccuracy ? 15000 : 10000,
            maximumAge: useHighAccuracy ? 5000 : 10000,
          },
        );
      } catch {
        setLoadingLocation(false);
        showToast({type: 0, message: t('home.location_error_generic')});
      }
    },
    [requestLocationPermission, retryGetLocation, t, dotRegion],
  );

  useEffect(() => {
    getLocationInternalRef.current = getLocationInternal;
  }, [getLocationInternal]);

  const getLocation = useCallback(async () => {
    if (locationRetryTimeoutRef.current)
      clearTimeout(locationRetryTimeoutRef.current);
    setLoadingLocation(true);
    setLocationRetryCount(0);
    await getLocationInternal(0);
  }, [getLocationInternal]);

  useEffect(() => {
    getLocationRef.current = getLocation;
  }, [getLocation]);

  useEffect(
    () => () => {
      if (locationRetryTimeoutRef.current)
        clearTimeout(locationRetryTimeoutRef.current);
    },
    [],
  );

  const getBestAddress = (results, qLat, qLng) => {
    if (!results || results.length === 0) return null;
    const isPlusCode = r =>
      Array.isArray(r.types) && r.types.includes('plus_code');
    const ADDRESS_TYPES = [
      'street_address',
      'premise',
      'subpremise',
      'route',
      'intersection',
    ];
    const ordered = results.find(
      r =>
        r.formatted_address &&
        !isPlusCode(r) &&
        Array.isArray(r.types) &&
        r.types.some(t => ADDRESS_TYPES.includes(t)),
    );
    if (ordered) return ordered.formatted_address;
    const usable = results.filter(r => r.formatted_address && !isPlusCode(r));
    if (usable.length) {
      const distTo = r => {
        const loc = r.geometry?.location;
        if (!loc || typeof qLat !== 'number' || typeof qLng !== 'number')
          return Infinity;
        const dLat = loc.lat - qLat;
        const dLng = loc.lng - qLng;
        return dLat * dLat + dLng * dLng;
      };
      return usable.reduce((a, b) => (distTo(b) < distTo(a) ? b : a))
        .formatted_address;
    }
    return results.find(r => r.formatted_address)?.formatted_address || null;
  };

  const getAddressFromCordinate = async (lat, lng) => {
    try {
      const {data} = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${locationConfig.APIkey}`,
      );
      return data?.results;
    } catch {
      return null;
    }
  };

  const throttledUpdateStatus = useRef(data => {
    const now = Date.now();
    const throttleMs = enRouteRef.current
      ? ENROUTE_UPDATE_STATUS_THROTTLE_MS
      : UPDATE_STATUS_THROTTLE_MS;
    if (now - lastUpdateStatusCall.current < throttleMs) return;
    lastUpdateStatusCall.current = now;
    dispatch(updateStatus({data}));
  }).current;

  const throttledGetClean = useCallback(() => {
    const now = Date.now();
    if (now - lastGetCleanCall.current < GET_CLEAN_THROTTLE_MS) return;
    lastGetCleanCall.current = now;
    dispatch(getClean());
  }, [dispatch]);

  useEffect(() => {
    dispatch(getClean());
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      getLocation();
      throttledGetClean();
    }, [getLocation, throttledGetClean]),
  );

  useEffect(() => {
    dispatch(authenticated());
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const tkn = await AsyncStorage.getItem('accessToken');
          setToken(tkn);
          if (!tkn) dispatch(logOut());
        } catch {}
      })();
    }, [dispatch]),
  );

  // ── Location watcher + camera follow / auto-rotate ───────────────────
  useEffect(() => {
    let watchId = null;

    if (user?.online) {
      try {
     //   KeepAwake?.activate();
      } catch {}

      watchId = Geolocation.watchPosition(
        async pos => {
          const crd = pos.coords;
          const {accept, reason, position, nextState} = evaluateFix(
            crd,
            lastFixRef.current,
          );
          lastFixRef.current = nextState;
          if (!accept) {
            console.log(`🚫 Rejected GPS fix (${reason})`);
            return;
          }
          crd.latitude = position.lat;
          crd.longitude = position.lng;

          setLocation({
            latitude: crd.latitude,
            longitude: crd.longitude,
            latitudeDelta: 0,
            longitudeDelta: 0,
          });

          dispatch(
            setLivePosition({
              lat: position.lat,
              lng: position.lng,
              accuracy: position.accuracy,
              at: Date.now(),
            }),
          );

          // Smooth marker motion
          dotRegion
            .timing({
              latitude: position.lat,
              longitude: position.lng,
              latitudeDelta: 0,
              longitudeDelta: 0,
              duration: 500,
              useNativeDriver: false,
            })
            .start();

          // Heading — may be -1 (iOS before first fix) or null on some
          // Androids. Normalize to a valid bearing.
          const rawHeading = Number(crd.heading);
          const heading =
            Number.isFinite(rawHeading) && rawHeading >= 0 ? rawHeading : 0;
          setCurrentHeading(heading);

          // ── Smooth camera follow + rotate ──────────────────────────
          // Rules:
          //   * Only drive the camera if the map is ready and the user
          //     hasn't taken over by panning/rotating (autoFollow).
          //   * Rotate whenever we have a *valid* heading, not only while
          //     moving — the whole point is the map should keep facing
          //     the way the device is facing, like Google Maps.
          //   * Interpolate camera over 700 ms so heading changes look
          //     smooth instead of snapping.
          if (mapReady && autoFollowRef.current && mapRef.current) {
            const now = Date.now();
            // Throttle: don't fire more than ~1.2 per second, but do
            // allow sub-second re-fires when heading has shifted > 15°.
            const headingDelta = Math.abs(
              ((heading - (lastCameraMoveRef.current?.h ?? heading) + 540) %
                360) -
                180,
            );
            const canMove =
              now - lastCameraMoveRef.current > 850 || headingDelta > 15;

            if (canMove) {
              lastCameraMoveRef.current = now;
              lastCameraMoveRef.current.h = heading;

              try {
                mapRef.current.animateCamera(
                  {
                    center: {
                      latitude: position.lat,
                      longitude: position.lng,
                    },
                    heading: rotateRef.current ? heading : 0,
                    pitch: 0,
                    zoom: 16,
                  },
                  {duration: 700},
                );
              } catch {}
            }
          }

          try {
            const now = Date.now();
            const timeDiff = now - lastGeocodeData.current.time;
            const dist = getDistance(
              {latitude: crd.latitude, longitude: crd.longitude},
              {
                latitude: lastGeocodeData.current.lat,
                longitude: lastGeocodeData.current.lng,
              },
            );

            if (dist > 500 || timeDiff > 300000) {
              lastGeocodeData.current = {
                lat: crd.latitude,
                lng: crd.longitude,
                time: now,
              };
              const result = await Geocoder.from(crd.latitude, crd.longitude);
              const formatted_address = getBestAddress(
                result.results,
                crd.latitude,
                crd.longitude,
              );
              if (
                formatted_address &&
                formatted_address !== '0' &&
                formatted_address !== 0 &&
                formatted_address.trim() !== ''
              ) {
                setLocationAddress(formatted_address);
                if (!pending) {
                  throttledUpdateStatus({
                    online: 1,
                    current_location: formatted_address,
                    current_position: {
                      lat: crd.latitude,
                      lng: crd.longitude,
                    },
                  });
                }
              }
            } else if (!pending) {
              const cachedAddress = locationAddressRef.current;
              throttledUpdateStatus({
                online: 1,
                current_position: {
                  lat: crd.latitude,
                  lng: crd.longitude,
                },
                ...(cachedAddress ? {current_location: cachedAddress} : {}),
              });
            }
          } catch (error) {
            console.log('❌ Geocoding failed in watchPosition:', error?.message);
          }
        },
        error => console.log('❌ Watch Error:', error.code, error.message),
        {
          enableHighAccuracy: true,
          distanceFilter: 10,
          interval: 5000,
          fastestInterval: 2000,
          maximumAge: 0,
          timeout: 20000,
        },
      );
      setWatchID(watchId);
    } else {
      try {
     //   KeepAwake?.deactivate();
      } catch {}
      if (watchID) Geolocation.clearWatch(watchID);
    }

    return () => {
      if (watchId !== null) Geolocation.clearWatch(watchId);
      try {
      //  KeepAwake?.deactivate();
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.online, pending, throttledUpdateStatus, dispatch, mapReady]);

  const [loadingOnline, setLoadingOnline]=useState(false)
  const handleGoOffline = () => {
    
    setLocationAddress(false);
    lastGeocodeData.current = {lat: 0, lng: 0, time: 0};
    dispatch(setUserOnlineStatus(0));
    dispatch(changeStatus({data: {online: 0}}));
  };

  const handleGoOnline = async location => {
    console.log('going online')
    if (!location?.latitude || !location?.longitude) {
          console.log('going online 2')

      getLocation();
      showToast({
        type: 1,
        message: loadingLocation
          ? t('home.getting_location_wait')
          : t('home.fetching_location_retry'),
      });
      return;
    }
    let addressToUse = locationAddress;
    if (!addressToUse) {
      try {
        setLoadingOnline(true)
        const results = await getAddressFromCordinate(
          location.latitude,
          location.longitude,
        );
        addressToUse = getBestAddress(results, location.latitude, location.longitude);
      } catch {}
    }
    dispatch(setUserOnlineStatus(1));
   await  dispatch(
      changeStatus({
        data: {
          online: 1,
          user_id: userCleanRequest?.user_id,
          current_location: addressToUse,
          current_position: {lat: location.latitude, lng: location.longitude},
        },
      }),
    );
  };

  const PusherClient = useMemo(() => {
    if (!token) return null;
    try {
      return new PusherConstructor(pusherConfigForRuntime.key, {
        ...pusherConfigForRuntime,
        wsPort: Number(pusherConfigForRuntime.wsPort),
        wssPort: Number(pusherConfigForRuntime.wssPort),
        auth: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        },
        userAuthentication: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        },
      });
    } catch {
      return null;
    }
  }, [token]);

  const echo = useMemo(() => {
    if (!PusherClient) return null;
    try {
      return new Echo({broadcaster: 'pusher', client: PusherClient});
    } catch {
      return null;
    }
  }, [PusherClient]);

  useCleanerChatSocket({
    echo,
    userId: user?.id,
    cleanId: userCleanRequest?.id ?? acceptedCleanRequest?.id,
  });

  useEffect(() => {
    if (!echo || !user?.id) return;

    const channel = echo.private(`clean.${user.id}`);
    channel.listen('Clean', e => {
      const rejectMsg = e?.clean?.reject?.message;
      setRejectMessage(rejectMsg);
      if (e?.clean?.clean?.clean_amend) dispatch(setMyActiveClean(e?.clean));
      if (e?.clean === null) {
        dispatch(resetCleanRequest(e?.clean));
      } else if (e?.clean?.status === 10) {
        dispatch(resetEndCleanRequest(e?.clean));
      } else if (e?.clean?.clean) {
        if (e?.clean?.status === 0) {
          dispatch(
            setMyCleanRequest({
              ...e.clean.clean,
              timeOfMatch: e.clean.created_at,
            }),
          );
        } else {
          throttledGetClean();
        }
      } else {
        throttledGetClean();
      }
    });

    return () => {
      try {
        channel.stopListening('Clean');
      } catch {}
    };
  }, [user?.id, echo, dispatch, throttledGetClean]);

  useEffect(() => {
    if (!userCleanRequest?.id || !user?.id || !echo) return;
    let chatChannel;
    let timeoutId = setTimeout(() => {
      try {
        chatChannel = echo.join(`chat.${userCleanRequest.id}`);
        chatChannel.listen('.chat.message', ({user: sender}) => {
          if (sender?.id !== user?.id) dispatch(incrementMessageCount());
        });
      } catch {}
    }, 500);
    return () => {
      clearTimeout(timeoutId);
      if (chatChannel && echo) {
        try {
          echo.leave(`chat.${userCleanRequest.id}`);
        } catch {}
      }
    };
  }, [userCleanRequest?.id, user?.id, echo, dispatch]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        triggerGPSReset();
      }
      appState.current = next;
    });
    return () => subscription.remove();
  }, [triggerGPSReset]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'active') {
        throttledGetClean();
        if (user?.online && location) getLocation();
      }
    });
    return () => subscription.remove();
  }, [throttledGetClean, user?.online, location, getLocation]);

  const reducedMotion = useReducedMotion();

  const renderBackdrop = useCallback(
    props => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={1}
        disappearsOnIndex={0}
        pressBehavior={'none'}
      />
    ),
    [],
  );

  const ProceedToVeiwRequestDetails = () => setShowModal(false);

  const greetingName = useMemo(() => {
    const n = user?.first_name || user?.name || '';
    return String(n).trim().split(/\s+/)[0] || 'there';
  }, [user?.first_name, user?.name]);

  const online = !!user?.online;

  // ── Recenter button ──────────────────────────────────────────────────
  const recenter = useCallback(() => {
    if (!location?.latitude || !mapRef.current) return;
    setAutoFollow(true);
    try {
      mapRef.current.animateCamera(
        {
          center: {latitude: location.latitude, longitude: location.longitude},
          heading: rotateRef.current ? currentHeading : 0,
          pitch: 0,
          zoom: 16,
        },
        {duration: 600},
      );
    } catch {}
  }, [location?.latitude, location?.longitude, currentHeading]);

  return (
    <ScreenContainer edges={['top']} style={{flex: 1, width, height}}>
      <GestureHandlerRootView style={{flex: 1, zIndex: 10}}>
        {location ? (
          <MapView
            ref={mapRef}
            key={isDark ? 'map-dark' : 'map-light'}
            zoomControlEnabled
            zoomEnabled
            scrollEnabled
            rotateEnabled
            pitchEnabled
            userInterfaceStyle={isDark ? 'dark' : 'light'}
            style={[styles.mapStyle, {marginTop: -90}]}
            region={{
              latitude: location.latitude,
              longitude: location.longitude,
              latitudeDelta: 0.0043,
              longitudeDelta: 0.0034,
            }}
            customMapStyle={isDark ? DARK_MAP_STYLE : []}
            onMapReady={() => setMapReady(true)}
            // User interactions pause camera follow until recenter is tapped.
            onPanDrag={() => setAutoFollow(false)}
            onRegionChangeComplete={() => {
              /* no-op */
            }}
            onPress={() => Keyboard.dismiss()}>
            <MarkerAnimated
              coordinate={dotRegion}
              anchor={{x: 0.5, y: 0.5}}
              flat
              tracksViewChanges>
              <PulsingDot heading={currentHeading} />
            </MarkerAnimated>
          </MapView>
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: palette.mapLoaderBg,
              paddingHorizontal: 32,
            }}>
            <View
              style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: palette.surfaceTint,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
              }}>
              <ActivityIndicator size="large" color={palette.primary} />
            </View>
            <Text
              style={{
                marginTop: 6,
                color: palette.textSecondary,
                fontSize: 14,
                textAlign: 'center',
              }}
              fontType={'roboto'}>
              {loadingLocation
                ? `${t('home.getting_location')}${
                    locationRetryCount > 0
                      ? ` (Retry ${locationRetryCount}/${MAX_LOCATION_RETRIES})`
                      : '...'
                  }`
                : t('home.location_required_to_map')}
            </Text>
            {!loadingLocation && (
              <TouchableOpacity
                onPress={getLocation}
                style={{
                  marginTop: 20,
                  paddingHorizontal: 22,
                  paddingVertical: 12,
                  borderRadius: 24,
                  backgroundColor: palette.primary,
                }}>
                <Text
                  style={{color: palette.textInverse, fontSize: 14}}
                  fontType={'roboto'}
                  semibold>
                  {t('home.refresh_location')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Floating profile chip */}
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: 14,
            left: 0,
            right: 0,
            alignItems: 'center',
            zIndex: 20,
          }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('profile')}
            activeOpacity={0.85}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingLeft: 4,
              paddingRight: 12,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: palette.surface,
              shadowColor: palette.shadow,
              shadowOpacity: 1,
              shadowRadius: 10,
              shadowOffset: {width: 0, height: 3},
              elevation: 4,
            }}>
            <Image
              source={{uri: user?.avatar}}
              style={{
                height: 28,
                width: 28,
                borderRadius: 14,
                backgroundColor: palette.surfaceTint,
              }}
            />
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
              <Text
                fontType={'roboto'}
                semibold
                numberOfLines={1}
                style={{fontSize: 13, color: palette.textPrimary, maxWidth: 140}}>
                {`Hi, ${greetingName}`}
              </Text>
              <PulsingStatus online={online} size={6} rings={2} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Recenter-to-device button (visible after user pans away) */}
        {location && !autoFollow ? (
          <TouchableOpacity
            onPress={recenter}
            activeOpacity={0.85}
            style={{
              position: 'absolute',
              right: 16,
              bottom: hasLiveJob ? 260 : 380,
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: palette.surface,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: palette.shadow,
              shadowOpacity: 1,
              shadowRadius: 10,
              shadowOffset: {width: 0, height: 3},
              elevation: 4,
              zIndex: 15,
            }}>
            <Feather name="navigation" size={18} color={palette.primary} />
          </TouchableOpacity>
        ) : null}

        {!hasLiveJob ? (
          <BottomSheet
            enableDynamicSizing={false}
            ref={bottomSheetRef}
            index={0}
            backdropComponent={renderBackdrop}
            animateOnMount={!reducedMotion}
            snapPoints={snapPoints}
            onChange={handleSheetChanges}
            backgroundStyle={{
              backgroundColor: palette.surface,
              borderRadius: 0,
            }}
            handleIndicatorStyle={{backgroundColor: palette.sheetHandle}}>
            <View style={{paddingHorizontal: 20, paddingTop: 4}}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 12,
                }}>
                <PulsingStatus online={online} size={14} rings={3} />
                <View style={{flex: 1}}>
                  <Text
                    fontType={'roboto'}
                    semibold
                    style={{fontSize: 22, color: palette.textPrimary}}>
                    {online ? t('home.youre_online') : t('home.youre_offline')}
                  </Text>
                  {!online && user?.online_at ? (
                    <Text
                      fontType={'roboto'}
                      style={{
                        fontSize: 12,
                        color: palette.textMuted,
                        marginTop: 2,
                      }}>
                      {t('home.last_seen_online')}{' '}
                      {user?.online_at?.endsWith('Z') &&
                      user?.online_at?.includes('T')
                        ? timeformatter(user?.online_at)
                        : user?.online_at}
                    </Text>
                  ) : null}
                  {online ? (
                    <Text
                      fontType={'roboto'}
                      style={{
                        fontSize: 12,
                        color: palette.success,
                        marginTop: 2,
                      }}>
                      {t('home.wont_receive_requests_offline') ||
                        'Receiving clean requests'}
                    </Text>
                  ) : null}
                </View>
              </View>

              {!online && !user?.online_at ? (
                <View
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 12,
                  }}>
                  <Text
                    fontType={'roboto'}
                    style={{
                      fontSize: 12,
                      color: palette.textSecondary,
                      lineHeight: 18,
                    }}>
                    {t('home.click_button_to_start')}
                  </Text>
                </View>
              ) : null}

              {online &&
              user?.current_location &&
              user?.current_location !== '0' &&
              String(user?.current_location).trim() !== '' ? (
                <View
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 12,
                    flexDirection: 'row',
                    gap: 10,
                  }}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: palette.surfaceTint,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={{fontSize: 16}}>📍</Text>
                  </View>
                  <View style={{flex: 1}}>
                    <Text
                      fontType={'roboto'}
                      style={{fontSize: 11, color: palette.textMuted}}>
                      {t('home.your_current_location')}
                    </Text>
                    <Text
                      fontType={'roboto'}
                      semibold
                      numberOfLines={2}
                      style={{
                        fontSize: 14,
                        color: palette.textPrimary,
                        marginTop: 2,
                      }}>
                      {user?.current_location}
                    </Text>
                  </View>
                </View>
              ) : null}

              <Online
                handleGoOffline={handleGoOffline}
                handleGoOnline={() => handleGoOnline(location)}
                online={user?.online}
              />
            </View>
          </BottomSheet>
        ) : null}

        {hasLiveJob ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
            pointerEvents="box-none">
            <CleanDetails
              latitude={location?.latitude}
              longitude={location?.longitude}
              rejectMessage={rejectMessage}
            />
          </View>
        ) : null}

        {showModal && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: 'transparent',
            }}>
            <Modal1
              style={{
                position: 'relative',
                bottom: 0,
                left: 0,
                right: 0,
                top: 0,
                height: 'auto',
                paddingVertical: 30,
                justifyContent: 'space-evenly',
                minHeight: 350,
                alignItems: 'center',
                backgroundColor: palette.surface,
              }}
              setShowModal={setShowModal}>
              <View style={{alignItems: 'center', gap: 20, width: '75%'}}>
                <Image
                  style={{height: 90}}
                  resizeMode="contain"
                  source={require('../../assets/media/icons/success.png')}
                />
                <Text
                  style={{fontSize: 20, color: palette.textPrimary}}
                  center
                  bold>
                  {t('home.matched_with_user')}
                </Text>
              </View>
              <Button
                text={t('common.ok')}
                pressed={ProceedToVeiwRequestDetails}
                height={52}
                style={{width: '80%'}}
              />
            </Modal1>
          </View>
        )}
      </GestureHandlerRootView>
    </ScreenContainer>
  );
};

export default Home;

const styles = StyleSheet.create({
  mapStyle: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});