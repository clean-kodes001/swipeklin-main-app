// Cleaner/components/Dashboard/ActiveCleanWrapper.jsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  Dimensions,
  PermissionsAndroid,
  Platform,
  View,
  StyleSheet,
} from 'react-native';
import MapView, {
  Marker,
  MarkerAnimated,
  AnimatedRegion,
} from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import {useDispatch, useSelector} from 'react-redux';
import Geolocation from '@react-native-community/geolocation';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {MaterialCommunityIcons} from '@expo/vector-icons';

import CleanDetails, {DirectionMarker} from './CleanDetails';
import {useTheme} from '@theme';
import {Button, Text} from '../../ui';
import {evaluateFix} from '../../utils/locationFilter';
import {updateStatus} from '../../store/actions/dashboard/updateStatus';
import {postLocationSample} from '../../store/actions/dashboard/postLocationSample';
import {
  setLivePosition,
  setPermissionState,
} from '../../store/reducer/userSlice';
import { Image } from 'expo-image';

const {width, height} = Dimensions.get('window');

const ENROUTE_PUSH_MS = 10000;
const MONITORED_STATUSES = [3, 4];
const DEFAULT_SAMPLE_INTERVAL_MS = 60000;
const GOOGLE_MAPS_APIKEY = 'AIzaSyDn0UxJc8Jvk-e_mAabhB1F_AQynS9y3g0';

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

const usePalette = () => {
  const {theme} = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    background: c.background ?? (isDark ? '#0E1020' : '#F5F6F8'),
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceMuted: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    surfaceTint: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A94A2'),
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
  };
};

const EmptyActiveClean = ({navigation}) => {
  const {t} = useTranslation();
  const palette = usePalette();

  return (
    <View
      style={{
        flex: 1,
        width,
        height,
        backgroundColor: palette.background,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
      }}>
      <View
        style={{
          width: 96,
          height: 96,
          borderRadius: 48,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 20,
        }}>
        <Image
          source={require('../../../assets/images/terms-icon.png')}
          style={{width: 100, height: 100}}
        />
      </View>

      <Text
        variant="h2"
        align="center"
        style={{color: palette.textPrimary}}>
        {t('activeClean.empty_title', {
          defaultValue: 'No active clean',
        })}
      </Text>

      <Text
        variant="body"
        align="center"
        style={{
          color: palette.textSecondary,
          marginTop: 10,
          lineHeight: 22,
          maxWidth: 300,
        }}>
        {t('activeClean.empty_subtitle', {
          defaultValue:
            'Once you accept a clean, the map, route and live job details will appear here.',
        })}
      </Text>

      <Text
        variant="caption"
        align="center"
        style={{
          color: palette.textMuted,
          marginTop: 14,
          lineHeight: 20,
          maxWidth: 300,
        }}>
        {t('activeClean.empty_hint', {
          defaultValue:
            'Your clean stuff will appear here. Make sure you are online on the Home tab to receive requests.',
        })}
      </Text>

      <Button
        label={t('activeClean.empty_cta', {
          defaultValue: 'Go to Home',
        })}
        onPress={() =>
          navigation?.navigate?.('Home') ??
          navigation?.navigate?.('Tabs', {screen: 'Home'})
        }
        size="lg"
        fullWidth
        style={{marginTop: 24, maxWidth: 280}}
      />
    </View>
  );
};

const ActiveCleanWrapper = ({navigation: propsNavigation}) => {
  const {t} = useTranslation();
  const {theme} = useTheme();
  const dispatch = useDispatch();

  // Prefer the navigation prop the parent passes, fall back to the hook.
  // This keeps navigation working when the screen is used standalone
  // (e.g. via a deep link) as well as embedded in MainTabs.
  const navHook = useNavigation();
  const navigation = propsNavigation ?? navHook;

  const acceptedCleanRequest = useSelector(
    s => s.user.acceptedCleanRequest,
  );
  const monitoringConfig = useSelector(
    s => s.user.monitoringConfig,
  );
  const livePosition = useSelector(s => s.user.livePosition);
  // ── NEW: read pendingRating so we can navigate to the rating screen
  //        exactly like Home does.
  const pendingRating = useSelector(s => s.user.pendingRating);

  const hasActiveClean = !!acceptedCleanRequest;

  const currentClean = acceptedCleanRequest?.clean ?? null;

  const jobDestination = currentClean?.position
    ? {
        latitude: currentClean.position.lat,
        longitude: currentClean.position.lng,
      }
    : null;

  const myPosition =
    livePosition?.lat != null && livePosition?.lng != null
      ? {
          latitude: livePosition.lat,
          longitude: livePosition.lng,
        }
      : null;

  const [rejectMessage, setRejectMessage] = useState(null);
  const [directionsOrigin, setDirectionsOrigin] = useState(null);
  const [currentHeading, setCurrentHeading] = useState(0);

  const lastOriginRef = useRef(null);
  const lastFixRef = useRef({lat: null, lng: null, time: 0, rejects: 0});

  const statusRef = useRef(null);
  const cleanerIdRef = useRef(null);
  const monitoringEnabledRef = useRef(true);
  const sampleIntervalRef = useRef(DEFAULT_SAMPLE_INTERVAL_MS);
  const lastPushRef = useRef(0);
  const lastSampleRef = useRef(0);

  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const lastCameraMoveRef = useRef(0);

  const dotRegion = useRef(
    new AnimatedRegion({
      latitude: myPosition?.latitude ?? 0,
      longitude: myPosition?.longitude ?? 0,
      latitudeDelta: 0,
      longitudeDelta: 0,
    }),
  ).current;

  // ── NEW: navigate to rate when pendingRating is set (matches Home).
  // Fires when the user focuses this tab AND when pendingRating lands
  // while already focused. Guarded so it can't double-navigate.
  const ratingNavigatedRef = useRef(null);
  useFocusEffect(
    useCallback(() => {
      if (
        pendingRating &&
        ratingNavigatedRef.current !== pendingRating
      ) {
        ratingNavigatedRef.current = pendingRating;
        navigation.navigate('rate', {id: pendingRating, status: 7});
      }
    }, [pendingRating, navigation]),
  );
  useEffect(() => {
    if (
      pendingRating &&
      ratingNavigatedRef.current !== pendingRating
    ) {
      ratingNavigatedRef.current = pendingRating;
      navigation.navigate('rate', {id: pendingRating, status: 7});
    }
  }, [pendingRating, navigation]);

  useEffect(() => {
    statusRef.current = acceptedCleanRequest?.status ?? null;
    cleanerIdRef.current = acceptedCleanRequest?.id ?? null;
  }, [acceptedCleanRequest?.status, acceptedCleanRequest?.id]);

  useEffect(() => {
    monitoringEnabledRef.current = monitoringConfig?.enabled !== false;
    sampleIntervalRef.current = monitoringConfig?.sample_interval_seconds
      ? monitoringConfig.sample_interval_seconds * 1000
      : DEFAULT_SAMPLE_INTERVAL_MS;
  }, [monitoringConfig?.enabled, monitoringConfig?.sample_interval_seconds]);

  const isMonitored = status => MONITORED_STATUSES.includes(status);

  const requestLocationPermission = useCallback(async () => {
    if (Platform.OS === 'ios') {
      return new Promise(resolve => {
        try {
          Geolocation.requestAuthorization(
            () => resolve(true),
            () => resolve(false),
          );
        } catch {
          resolve(false);
        }
      });
    }
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: t('common.location_access_message'),
          buttonPositive: 'OK',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }, [t]);

  const getOneShotFix = useCallback(async () => {
    try {
      const granted = await requestLocationPermission();
      dispatch(setPermissionState(granted ? 'granted' : 'denied'));
      if (!granted) return;

      Geolocation.getCurrentPosition(
        position => {
          const {latitude, longitude, accuracy} = position.coords;
          dispatch(
            setLivePosition({
              lat: latitude,
              lng: longitude,
              accuracy,
              at: Date.now(),
            }),
          );
        },
        () => {},
        {enableHighAccuracy: true, timeout: 30000, maximumAge: 10000},
      );
    } catch {}
  }, [requestLocationPermission, dispatch]);

  useEffect(() => {
    if (!hasActiveClean) return;
    getOneShotFix();
  }, [getOneShotFix, hasActiveClean]);

  const sendSample = useCallback(
    (coords, source) => {
      if (!monitoringEnabledRef.current) return;
      if (!isMonitored(statusRef.current)) return;
      if (!cleanerIdRef.current) return;

      dispatch(
        postLocationSample({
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

  useEffect(() => {
    if (!hasActiveClean) return;

    let watchId = null;
    let mounted = true;

    const start = async () => {
      const granted = await requestLocationPermission();
      if (!mounted) return;
      dispatch(setPermissionState(granted ? 'granted' : 'denied'));
      if (!granted) return;

      watchId = Geolocation.watchPosition(
        position => {
          const {accept, position: smoothed, nextState} = evaluateFix(
            position.coords,
            lastFixRef.current,
          );
          lastFixRef.current = nextState;
          if (!accept) return;

          const {heading: rawHeading, speed} = position.coords;
          const heading = smoothed.heading ?? rawHeading ?? 0;

          dotRegion
            .timing({
              latitude: smoothed.lat,
              longitude: smoothed.lng,
              latitudeDelta: 0,
              longitudeDelta: 0,
              duration: 500,
              useNativeDriver: false,
            })
            .start();

          setCurrentHeading(heading);

          const now = Date.now();
          if (mapReady && now - lastCameraMoveRef.current > 1000) {
            lastCameraMoveRef.current = now;
            const headingValid =
              Number.isFinite(heading) && heading >= 0 && (speed ?? 0) > 0.5;
            mapRef.current?.animateCamera(
              {
                center: {latitude: smoothed.lat, longitude: smoothed.lng},
                heading: headingValid ? heading : 0,
                pitch: 0,
                zoom: 16,
              },
              {duration: 800},
            );
          }

          dispatch(
            setLivePosition({
              lat: smoothed.lat,
              lng: smoothed.lng,
              accuracy: smoothed.accuracy,
              at: Date.now(),
            }),
          );

          const status = statusRef.current;

          if (status === 1 && now - lastPushRef.current >= ENROUTE_PUSH_MS) {
            lastPushRef.current = now;
            dispatch(
              updateStatus({
                data: {
                  online: 1,
                  current_position: {lat: smoothed.lat, lng: smoothed.lng},
                },
              }),
            );
          }

          if (
            isMonitored(status) &&
            now - lastSampleRef.current >= sampleIntervalRef.current
          ) {
            lastSampleRef.current = now;
            sendSample(smoothed, 'heartbeat');
          }
        },
        error => {
          if (error?.code === 1 && isMonitored(statusRef.current)) {
            dispatch(setPermissionState('denied'));
            sendSample(null, 'permission_lost');
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 10000,
          distanceFilter: 10,
        },
      );
    };

    start();

    return () => {
      mounted = false;
      if (watchId != null) Geolocation.clearWatch(watchId);
    };
  }, [
    requestLocationPermission,
    dispatch,
    sendSample,
    dotRegion,
    mapReady,
    hasActiveClean,
  ]);

  useEffect(() => {
    if (!hasActiveClean) return;
    const subscription = AppState.addEventListener('change', next => {
      if (next !== 'active') return;
      if (!monitoringEnabledRef.current) return;
      if (!isMonitored(statusRef.current)) return;

      Geolocation.getCurrentPosition(
        position => {
          const {latitude, longitude, accuracy} = position.coords;
          dispatch(setPermissionState('granted'));
          lastSampleRef.current = Date.now();
          sendSample({lat: latitude, lng: longitude, accuracy}, 'foreground');
        },
        error => {
          if (error?.code === 1) {
            dispatch(setPermissionState('denied'));
            sendSample(null, 'permission_lost');
          }
        },
        {enableHighAccuracy: true, timeout: 15000, maximumAge: 0},
      );
    });
    return () => subscription.remove();
  }, [dispatch, sendSample, hasActiveClean]);

  useEffect(() => {
    if (!myPosition) return;
    if (acceptedCleanRequest?.status !== 1) return;

    if (
      !lastOriginRef.current ||
      Math.abs(lastOriginRef.current.latitude - myPosition.latitude) >
        0.0005 ||
      Math.abs(lastOriginRef.current.longitude - myPosition.longitude) > 0.0005
    ) {
      lastOriginRef.current = myPosition;
      setDirectionsOrigin(myPosition);
    }
  }, [myPosition, acceptedCleanRequest?.status]);

  const initialRegion = useMemo(() => {
    const center = jobDestination ?? myPosition;
    if (!center) return null;
    return {
      latitude: center.latitude,
      longitude: center.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    };
  }, [jobDestination, myPosition]);

  const palette = usePalette();

  if (!hasActiveClean) {
    return <EmptyActiveClean navigation={navigation} />;
  }

  if (!initialRegion) {
    return (
      <View
        style={{
          flex: 1,
          width,
          height,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: palette.background,
        }}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  const isDark = palette.isDark;

  return (
    <View style={{flex: 1, width, height}}>
      <MapView
        ref={mapRef}
        zoomControlEnabled
        zoomEnabled
        scrollEnabled
        rotateEnabled
        pitchEnabled
        userInterfaceStyle={isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFillObject}
        initialRegion={initialRegion}
        showsUserLocation={false}
        followsUserLocation={false}
        onMapReady={() => setMapReady(true)}
        customMapStyle={isDark ? DARK_MAP_STYLE : []}>
        {myPosition && (
          <MarkerAnimated
            coordinate={dotRegion}
            anchor={{x: 0.5, y: 0.5}}
            flat
            tracksViewChanges>
            <DirectionMarker heading={currentHeading} size={18} />
          </MarkerAnimated>
        )}

        {jobDestination && (
          <Marker
            coordinate={jobDestination}
            title={t('cleanerDashboard.cleaning_location_address')}
            anchor={{x: 0.5, y: 1}}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#000',
                shadowOpacity: 0.2,
                shadowRadius: 6,
                shadowOffset: {width: 0, height: 2},
                elevation: 4,
              }}>
              <MaterialCommunityIcons
                name="map-marker"
                size={28}
                color="#D6293E"
              />
            </View>
          </Marker>
        )}

        {jobDestination &&
        acceptedCleanRequest?.status === 1 &&
        (directionsOrigin || myPosition) ? (
          <MapViewDirections
            strokeColor="#286AB8"
            strokeWidth={6}
            timePrecision="now"
            optimizeWaypoints
            origin={directionsOrigin || myPosition}
            destination={jobDestination}
            apikey={GOOGLE_MAPS_APIKEY}
            onError={() => {}}
          />
        ) : null}
      </MapView>

      <CleanDetails
        latitude={myPosition?.latitude}
        longitude={myPosition?.longitude}
        rejectMessage={rejectMessage}
      />
    </View>
  );
};

export default ActiveCleanWrapper;