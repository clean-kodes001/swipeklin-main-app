// Cleaner/components/Dashboard/Home.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Keyboard,
  PermissionsAndroid,
  Platform,
  Pressable,
  TouchableOpacity,
  View,
  Dimensions,
} from 'react-native';
import Geocoder from 'react-native-geocoding';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import BottomSheet, { BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import MapView, { Marker } from 'react-native-maps';
import Pusher from 'pusher-js/react-native';
import Echo from 'laravel-echo';
import Geolocation from '@react-native-community/geolocation';
import KeepAwake from 'react-native-keep-awake';
import { getDistance } from 'geolib';
import { useFocusEffect } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';

import pusherConfig from '../../pusher.json';
import locationConfig from '../../../googleLocation.json';
import { Screen, Text, Button, Modal as UIModal } from '../../ui';
import { useTheme } from '@theme';
import { authenticated } from '../../store/actions/onboarding/authenticated';
import { changeStatus } from '../../store/actions/dashboard/changeStatus';
import { updateStatus } from '../../store/actions/dashboard/updateStatus';
import { getClean } from '../../store/actions/dashboard/getClean';
import {
  logOut,
  resetCleanRequest,
  resetEndCleanRequest,
  setMyActiveClean,
  setMyCleanRequest,
  setUserOnlineStatus,
  setLivePosition,
  incrementMessageCount,
} from '../../store/reducer/userSlice';
import { evaluateFix } from '../../utils/locationFilter';
import { showToast } from '../../utils/showToast';
import Online from '../Buttons/Online';
import PulsingStatus from '../Buttons/PulsingStatus';
import CleanDetails from './CleanDetails';
import timeformatter from '@/Cleaner/utils/timeformatter';

const { width, height } = Dimensions.get('window');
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

const Home = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  Geocoder.init(locationConfig.APIkey);
  Geolocation.setRNConfiguration({
    skipPermissionRequests: false,
    authorizationLevel: 'whenInUse',
  });

  const dispatch = useDispatch();

  const [token, setToken] = useState();
  const [showModal, setShowModal] = useState(false);

  const bottomSheetRef = useRef();
  const getLocationRef = useRef(null);
  const getLocationInternalRef = useRef(null);

  const appState = useRef(AppState.currentState);
  const lastGetCleanCall = useRef(0);
  const lastUpdateStatusCall = useRef(0);
  const lastGeocodeData = useRef({ lat: 0, lng: 0, time: 0 });
  const lastFixRef = useRef({ lat: null, lng: null, time: 0, rejects: 0 });
  const GET_CLEAN_THROTTLE_MS = 2000;
  const UPDATE_STATUS_THROTTLE_MS = 30000;
  const ENROUTE_UPDATE_STATUS_THROTTLE_MS = 10000;

  const snapPoints = useMemo(() => [340], []);
  const handleSheetChanges = useCallback(() => {}, []);

  const userCleanRequest = useSelector(state => state.user.cleanRequest);
  const acceptedCleanRequest = useSelector(state => state.user.acceptedCleanRequest);

  const enRouteRef = useRef(false);
  useEffect(() => {
    enRouteRef.current = acceptedCleanRequest?.status === 1;
  }, [acceptedCleanRequest?.status]);

  const { user, pending, pendingRating } = useSelector(state => state.user);

  useEffect(() => {
    if (pendingRating) {
      navigation.navigate('rate', { id: pendingRating, status: 7 });
    }
  }, [pendingRating, navigation]);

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
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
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
      const timeoutPromise = new Promise(res => setTimeout(() => res('granted'), 1000));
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
        showToast({ type: 0, message: t('home.location_perm_denied_permanent') });
        return false;
      }
      showToast({ type: 0, message: t('home.location_perm_denied') });
      return false;
    } catch {
      showToast({ type: 0, message: t('home.location_perm_failed') });
      return false;
    }
  }, [t]);

  const [location, setLocation] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationAddress, setLocationAddress] = useState(false);
  const [watchID, setWatchID] = useState(null);
  const [rejectMessage, setRejectMessage] = useState(null);

  const retryGetLocation = useCallback(
    retryCount => {
      if (retryCount >= MAX_LOCATION_RETRIES) {
        if (!hasTriggeredHardReset.current) {
          hasTriggeredHardReset.current = true;
          showToast({ type: 1, message: t('home.gps_resetting') });
          triggerGPSReset();
          return;
        }
        setLoadingLocation(false);
        showToast({ type: 0, message: t('home.location_error_unavailable') });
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
            setLocation({ latitude, longitude, latitudeDelta: 0, longitudeDelta: 0 });
            setLoadingLocation(false);
            setLocationRetryCount(0);
          },
          error => {
            if (error.code === 1) {
              setLoadingLocation(false);
              showToast({ type: 0, message: t('home.location_error_denied') });
            } else if (
              (error.code === 2 || error.code === 3) &&
              Platform.OS === 'android' &&
              useHighAccuracy
            ) {
              getLocationInternalRef.current?.(retryCount, false);
            } else if (error.code === 2 || error.code === 3) {
              retryGetLocation(retryCount);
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
        showToast({ type: 0, message: t('home.location_error_generic') });
      }
    },
    [requestLocationPermission, retryGetLocation, t],
  );

  useEffect(() => {
    getLocationInternalRef.current = getLocationInternal;
  }, [getLocationInternal]);

  const getLocation = useCallback(async () => {
    if (locationRetryTimeoutRef.current) clearTimeout(locationRetryTimeoutRef.current);
    setLoadingLocation(true);
    setLocationRetryCount(0);
    await getLocationInternal(0);
  }, [getLocationInternal]);

  useEffect(() => {
    getLocationRef.current = getLocation;
  }, [getLocation]);

  useEffect(() => () => {
    if (locationRetryTimeoutRef.current) clearTimeout(locationRetryTimeoutRef.current);
  }, []);

  const getBestAddress = (results, qLat, qLng) => {
    if (!results || results.length === 0) return null;
    const isPlusCode = r => Array.isArray(r.types) && r.types.includes('plus_code');
    const ADDRESS_TYPES = ['street_address', 'premise', 'subpremise', 'route', 'intersection'];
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
        if (!loc) return Infinity;
        const dLat = loc.lat - qLat;
        const dLng = loc.lng - qLng;
        return dLat * dLat + dLng * dLng;
      };
      return usable.reduce((a, b) => (distTo(b) < distTo(a) ? b : a)).formatted_address;
    }
    return results.find(r => r.formatted_address)?.formatted_address || null;
  };

  const getAddressFromCordinate = async (lat, lng) => {
    try {
      const { data } = await axios.get(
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
    dispatch(updateStatus({ data }));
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
          const token = await AsyncStorage.getItem('accessToken');
          setToken(token);
          if (!token) dispatch(logOut());
        } catch {}
      })();
    }, [dispatch]),
  );

  useEffect(() => {
    let watchId = null;
    if (user?.online && location?.latitude) {
      try {
        KeepAwake?.activate();
      } catch {}
      watchId = Geolocation.watchPosition(
        async pos => {
          const crd = pos.coords;
          const { accept, reason, position, nextState } = evaluateFix(crd, lastFixRef.current);
          lastFixRef.current = nextState;
          if (!accept) {
            console.log(`🚫 Rejected GPS fix (${reason})`);
            return;
          }
          crd.latitude = position.lat;
          crd.longitude = position.lng;
          const region = {
            latitude: crd.latitude,
            longitude: crd.longitude,
            latitudeDelta: 0,
            longitudeDelta: 0,
          };
          setLocation(region);
          dispatch(
            setLivePosition({
              lat: position.lat,
              lng: position.lng,
              accuracy: position.accuracy,
              at: Date.now(),
            }),
          );
          try {
            const now = Date.now();
            const timeDiff = now - lastGeocodeData.current.time;
            const dist = getDistance(
              { latitude: crd.latitude, longitude: crd.longitude },
              { latitude: lastGeocodeData.current.lat, longitude: lastGeocodeData.current.lng },
            );
            if (dist > 500 || timeDiff > 300000) {
              lastGeocodeData.current = { lat: crd.latitude, lng: crd.longitude, time: now };
              const result = await Geocoder.from(crd.latitude, crd.longitude);
              const formatted_address = getBestAddress(result.results, crd.latitude, crd.longitude);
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
                    current_position: { lat: crd.latitude, lng: crd.longitude },
                  });
                }
              }
            } else if (!pending) {
              throttledUpdateStatus({
                online: 1,
                current_position: { lat: crd.latitude, lng: crd.longitude },
                ...(locationAddress ? { current_location: locationAddress } : {}),
              });
            }
          } catch (error) {
            console.log('Geocoding failed in watchPosition:', error?.message);
          }
        },
        error => console.log('Watch Error:', error.code, error.message),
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
        KeepAwake?.deactivate();
      } catch {}
      if (watchID) Geolocation.clearWatch(watchID);
    }
    return () => {
      if (watchId !== null) Geolocation.clearWatch(watchId);
      try {
        KeepAwake?.deactivate();
      } catch {}
    };
  }, [
    user?.online,
    location?.latitude,
    pending,
    locationAddress,
    throttledUpdateStatus,
    watchID,
    dispatch,
  ]);

  const handleGoOnline = async location => {
    if (!location?.latitude || !location?.longitude) {
      getLocation();
      showToast({
        type: 1,
        message: loadingLocation ? t('home.getting_location_wait') : t('home.fetching_location_retry'),
      });
      return;
    }
    let addressToUse = locationAddress;
    if (!addressToUse) {
      try {
        const results = await getAddressFromCordinate(location.latitude, location.longitude);
        addressToUse = getBestAddress(results, location.latitude, location.longitude);
      } catch {}
    }
    dispatch(
      changeStatus({
        data: {
          online: 1,
          user_id: userCleanRequest?.user_id,
          current_location: addressToUse,
          current_position: { lat: location.latitude, lng: location.longitude },
        },
      }),
    );
  };

  const handleGoOffline = () => {
    setLocationAddress(false);
    lastGeocodeData.current = { lat: 0, lng: 0, time: 0 };
    dispatch(changeStatus({ data: { online: 0 } }));
  };

  const PusherClient = useMemo(() => {
    if (!token) return null;
    try {
      return new PusherConstructor(pusherConfigForRuntime.key, {
        ...pusherConfigForRuntime,
        wsPort: Number(pusherConfigForRuntime.wsPort),
        wssPort: Number(pusherConfigForRuntime.wssPort),
        auth: {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        },
        userAuthentication: {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        },
      });
    } catch {
      return null;
    }
  }, [token]);

  const echo = useMemo(() => {
    if (!PusherClient) return null;
    try {
      return new Echo({ broadcaster: 'pusher', client: PusherClient });
    } catch {
      return null;
    }
  }, [PusherClient]);

  useEffect(() => {
    if (!echo || !user?.id) return;
    echo
      .private(`clean.${user.id}`)
      .listen('Clean', e => {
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
      })
      .subscribed(() => {})
      .error(() => {});

    echo
      .private(`user.${user.id}`)
      .listen('UserStatusUpdated', e => {
        if (e?.online !== undefined) {
          dispatch(setUserOnlineStatus(e.online));
          if (e.online === 0 || e.online === false) {
            showToast({ type: 1, message: e?.message || t('home.taken_offline') });
          }
        }
      })
      .subscribed(() => {})
      .error(() => {});

    return () => {
      echo.leaveAllChannels();
    };
  }, [user?.id, echo, dispatch, throttledGetClean, t]);

  useEffect(() => {
    if (!userCleanRequest?.id || !user?.id || !echo) return;
    let chatChannel;
    let timeoutId = setTimeout(() => {
      try {
        chatChannel = echo.join(`chat.${userCleanRequest.id}`);
        chatChannel.listen('.chat.message', ({ user: sender }) => {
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
        appearsOnIndex={0}
        pressBehavior={'none'}
        animatedIndex={{ value: 0 }}
      />
    ),
    [],
  );

  const ProceedToVeiwRequestDetails = () => setShowModal(false);

  const online = !!user?.online;

  return (
    <>
      {userCleanRequest ? (
        <CleanDetails
          latitude={location?.latitude}
          longitude={location?.longitude}
          rejectMessage={rejectMessage}
        />
      ) : (
        <Screen edges={['top']}>
          <GestureHandlerRootView style={{ flex: 1, zIndex: 10 }}>
            <Pressable
              onPress={() => Keyboard.dismiss()}
              style={{ flex: 1 }}
            >
              {location ? (
                <MapView
                  zoomControlEnabled
                  zoomEnabled
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                  region={{
                    latitude: location.latitude,
                    longitude: location.longitude,
                    latitudeDelta: 0.0043,
                    longitudeDelta: 0.0034,
                  }}
                >
                  <Marker
                    coordinate={{ latitude: location.latitude, longitude: location.longitude }}
                    title={t('home.my_location')}
                    description={t('home.marker_description')}
                  />
                </MapView>
              ) : (
                <View
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.background,
                    paddingHorizontal: 32,
                  }}
                >
                  <View
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: 44,
                      backgroundColor: colors.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 20,
                    }}
                  >
                    <Feather name="map-pin" size={38} color={colors.primary} />
                  </View>
                  <Text variant="h3" weight="semibold" align="center">
                    {loadingLocation ? t('home.getting_location') : t('home.location_required_to_map')}
                  </Text>
                  {loadingLocation && locationRetryCount > 0 ? (
                    <Text variant="caption" color="textMuted" align="center" style={{ marginTop: 6 }}>
                      Retry {locationRetryCount}/{MAX_LOCATION_RETRIES}
                    </Text>
                  ) : null}
                  {loadingLocation ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primary}
                      style={{ marginTop: 20 }}
                    />
                  ) : (
                    <Button
                      label={t('home.refresh_location')}
                      variant="outline"
                      size="sm"
                      onPress={getLocation}
                      style={{ marginTop: 20 }}
                    />
                  )}
                </View>
              )}
            </Pressable>

            {/* Avatar chip - top left */}
            <TouchableOpacity
              onPress={() => navigation.navigate('profile')}
              activeOpacity={0.85}
              style={{
                position: 'absolute',
                top: 16,
                left: 16,
                width: 52,
                height: 52,
                borderRadius: 26,
                borderWidth: 3,
                borderColor: colors.background,
                overflow: 'hidden',
                shadowColor: '#000',
                shadowOpacity: 0.15,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
                elevation: 4,
              }}
            >
              <Image
                source={{ uri: user?.avatar }}
                style={{ height: '100%', width: '100%' }}
              />
            </TouchableOpacity>

            {/* Online status pill - top right */}
            <View
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingLeft: 12,
                paddingRight: 14,
                paddingVertical: 8,
                borderRadius: 22,
                backgroundColor: colors.surface,
                shadowColor: '#000',
                shadowOpacity: 0.12,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 2 },
                elevation: 4,
              }}
            >
              <PulsingStatus online={online} size={10} rings={2} />
              <Text
                variant="caption"
                weight="semibold"
                color={online ? 'success' : 'textMuted'}
                style={{ fontSize: 12 }}
              >
                {online ? t('home.youre_online') : t('home.youre_offline')}
              </Text>
            </View>

            {/* Bottom sheet */}
            <BottomSheet
              enableDynamicSizing={false}
              ref={bottomSheetRef}
              index={0}
              backdropComponent={renderBackdrop}
              animateOnMount={!reducedMotion}
              snapPoints={snapPoints}
              onChange={handleSheetChanges}
              backgroundStyle={{ backgroundColor: colors.surface }}
              handleIndicatorStyle={{ backgroundColor: colors.borderStrong }}
            >
              <View style={{ paddingHorizontal: 20, paddingTop: 4 }}>
                {/* Status header */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <PulsingStatus online={online} size={14} rings={3} />
                  <View style={{ flex: 1 }}>
                    <Text variant="h2" weight="bold" style={{ fontSize: 20 }}>
                      {online ? t('home.youre_online') : t('home.youre_offline')}
                    </Text>
                    {!online && user?.online_at ? (
                      <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
                        {t('home.last_seen_online')}{' '}
                        {user?.online_at?.endsWith('Z') && user?.online_at?.includes('T')
                          ? timeformatter(user?.online_at)
                          : user?.online_at}
                      </Text>
                    ) : null}
                    {online ? (
                      <Text variant="caption" color="success" style={{ marginTop: 2 }}>
                        {t('home.wont_receive_requests_offline') || 'Receiving clean requests'}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {/* Offline prompt */}
                {!online && !user?.online_at ? (
                  <View
                    style={{
                      backgroundColor: colors.surfaceMuted,
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 12,
                    }}
                  >
                    <Text variant="caption" color="textMuted" style={{ lineHeight: 18 }}>
                      {t('home.click_button_to_start')}
                    </Text>
                  </View>
                ) : null}

                {/* Current location card */}
                {online &&
                user?.current_location &&
                user?.current_location !== '0' &&
                user?.current_location.trim() !== '' ? (
                  <View
                    style={{
                      backgroundColor: colors.surfaceMuted,
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 12,
                      flexDirection: 'row',
                      gap: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.primarySoft,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Feather name="map-pin" size={14} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="caption" color="textMuted">
                        {t('home.your_current_location')}
                      </Text>
                      <Text
                        variant="bodySmall"
                        weight="semibold"
                        numberOfLines={2}
                        style={{ marginTop: 2 }}
                      >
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

            {showModal && (
              <UIModal visible={showModal} onClose={ProceedToVeiwRequestDetails} variant="center">
                <View style={{ alignItems: 'center', gap: 20 }}>
                  <Image
                    style={{ height: 90 }}
                    resizeMode="contain"
                    source={require('../../../assets/media/icons/success.png')}
                  />
                  <Text variant="h3" align="center">
                    {t('home.matched_with_user')}
                  </Text>
                </View>
                <Button
                  label={t('common.ok')}
                  onPress={ProceedToVeiwRequestDetails}
                  fullWidth
                  style={{ marginTop: 20 }}
                />
              </UIModal>
            )}
          </GestureHandlerRootView>
        </Screen>
      )}
    </>
  );
};

export default Home; 