// Cleaner/components/Dashboard/CleanDetails.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Clipboard,
  Dimensions,
  Image,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import MapView, { Marker } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import ImageView from 'react-native-image-viewing';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getDistance, getPreciseDistance } from 'geolib';

import { Screen, Text, Button } from '../../ui';
import { useTheme } from '@theme';
import { showToast } from '../../utils/showToast';
import { getClean } from '../../store/actions/dashboard/getClean';
import { acceptClean } from '../../store/actions/dashboard/acceptClean';
import { rejectClean } from '../../store/actions/dashboard/rejectClean';
import { resetCleanRequest } from '../../store/reducer/userSlice';
import { timeformatter } from '../../utils/timeformatter';
import { formatDistance, originDriftThresholdM } from '../../utils/distanceDisplay';
import CleanDeepDetails from './CleanDeepDetails';
import CleanDetailsButtons from './CleanDetailsButtons';
import JobSiteBanner from './JobSiteBanner';
import JobSiteDisclosure from './JobSiteDisclosure';

const { width, height } = Dimensions.get('window');
const GOOGLE_MAPS_APIKEY = 'AIzaSyDn0UxJc8Jvk-e_mAabhB1F_AQynS9y3g0';

// ── Theme palette ──────────────────────────────────────────────────────
const usePalette = () => {
  const { theme } = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceMuted: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    surfaceTint: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    background: c.background ?? (isDark ? '#0E1020' : '#F5F6F8'),
    border: c.border ?? c.borderStrong ?? (isDark ? '#2A2E45' : '#E4E4EA'),
    divider: c.divider ?? (isDark ? '#232739' : '#ECECF1'),
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A94A2'),
    textInverse: c.textInverse ?? '#FFFFFF',
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    success: c.success ?? '#0CBC87',
    danger: c.danger ?? '#D6293E',
    star: '#F8C22E',
  };
};

const CleanDetails = ({ latitude, longitude, rejectMessage }) => {
  const { t } = useTranslation();
  const palette = usePalette();
  const dispatch = useDispatch();
  const navigation = useNavigation();

  const acceptedCleanRequest = useSelector((s) => s.user.acceptedCleanRequest);
  const data = useSelector((s) => s.user.cleanRequest);
  const customerUser = data?.clean?.user ?? data?.user ?? null;

  // When there's no pending request and no accepted clean, the map must
  // not render — this component falls back to a clean empty-state card.
  const hasActiveJob = !!(acceptedCleanRequest || data);

  const [viewerVisible, setViewerVisible] = useState(false);
  const [distanceKm, setDistanceInKm] = useState(null);
  const [routeFailed, setRouteFailed] = useState(false);
  const [directionsOrigin, setDirectionsOrigin] = useState(null);
  const lastOriginRef = useRef(null);

  const {
    user,
    cleanRequest,
    activeAmend,
    localTimeRequestCameIn,
    arrivedState,
    serverTimeOffset,
    cleanStartedState,
  } = useSelector((s) => s.user);

  const [walkThroughState, setWalkThroughState] = useState(
    cleanRequest?.images_time?.start,
  );
  useEffect(() => {
    setWalkThroughState(cleanRequest?.images_time?.start);
  }, [cleanRequest?.images_time?.start]);

  const [time, setTime] = useState({ min: '00', sec: '30' });
  const [timeDis, setTimeDis] = useState({ min: '00', sec: '00' });
  const [workingTimer, setWorkingTimer] = useState({});
  const [timeinterval, setTimeinterval] = useState();

  const [arrivedTimer, setArrivedTimer] = useState({ min: '05', sec: '00' });
  const arrivedTimerFormatted = `${arrivedTimer.min}:${arrivedTimer.sec}`;

  const [walkThroughTimer, setWalkThroughTimer] = useState(() => {
    const initialWalkThroughState = data?.images_time?.start;
    if (!initialWalkThroughState) return { hr: '00', min: '00', sec: '00' };
    const walkThroughDate = new Date(initialWalkThroughState);
    if (isNaN(walkThroughDate.getTime())) {
      return { hr: '00', min: '00', sec: '00' };
    }
    const elapsed = new Date() - walkThroughDate;
    const hr = Math.floor((elapsed / (1000 * 60 * 60)) % 24);
    const min = Math.floor((elapsed / (1000 * 60)) % 60);
    const sec = Math.floor((elapsed / 1000) % 60);
    return {
      hr: hr < 10 ? `0${hr}` : String(hr),
      min: min < 10 ? `0${min}` : String(min),
      sec: sec < 10 ? `0${sec}` : String(sec),
    };
  });
  const [
    walkThroughTimerTimeinterval,
    setWalkThroughTimerTimeinterval,
  ] = useState();

  const activeSnapPoints = useMemo(() => ['45%', '75%', '100%'], []);
  const snapPoints = useMemo(() => [210, 210], []);
  const handleSheetChanges = useCallback(() => {}, []);

  // Directions origin throttle
  useEffect(() => {
    if (!latitude || !longitude || acceptedCleanRequest?.status !== 1) return;
    const next = { latitude, longitude };
    if (
      !lastOriginRef.current ||
      getPreciseDistance(lastOriginRef.current, next) >=
        originDriftThresholdM(distanceKm)
    ) {
      lastOriginRef.current = next;
      setDirectionsOrigin(next);
    }
  }, [latitude, longitude, acceptedCleanRequest?.status, distanceKm]);

  // Walk-through timer (counts up)
  useEffect(() => {
    let _interval;
    if (!walkThroughState && walkThroughTimerTimeinterval) {
      clearInterval(walkThroughTimerTimeinterval);
      setWalkThroughTimerTimeinterval(null);
    } else if (walkThroughState) {
      _interval = setInterval(() => {
        const deviceNow = new Date().getTime();
        const adjustedNow = deviceNow + (serverTimeOffset || 0);
        let elapsed = adjustedNow - new Date(walkThroughState).getTime();
        if (elapsed < 0) elapsed = 0;
        const hr = Math.floor((elapsed / (1000 * 60 * 60)) % 24);
        const min = Math.floor((elapsed / (1000 * 60)) % 60);
        const sec = Math.floor((elapsed / 1000) % 60);
        setWalkThroughTimer({
          hr: hr < 10 ? `0${hr}` : `${hr}`,
          min: min < 10 ? `0${min}` : `${min}`,
          sec: sec < 10 ? `0${sec}` : `${sec}`,
        });
        setWalkThroughTimerTimeinterval(_interval);
      }, 1000);
    }
    return () => clearInterval(walkThroughTimerTimeinterval);
  }, [walkThroughState, serverTimeOffset]);

  // Arrived 5-min countdown
  useEffect(() => {
    let _interval;
    if (arrivedState && acceptedCleanRequest?.status === 3 && !walkThroughState) {
      const calcRemaining = () => {
        const deviceNow = new Date().getTime();
        const adjustedNow = deviceNow + (serverTimeOffset || 0);
        const start = new Date(arrivedState).getTime();
        const limitMs = 5 * 60 * 1000;
        let remaining = limitMs - (adjustedNow - start);
        if (remaining < 0) remaining = 0;
        if (remaining > limitMs) remaining = limitMs;
        return remaining;
      };
      const init = calcRemaining();
      const initMin = Math.floor(init / 60000);
      const initSec = Math.floor((init % 60000) / 1000);
      setArrivedTimer({
        min: initMin < 10 ? `0${initMin}` : String(initMin),
        sec: initSec < 10 ? `0${initSec}` : String(initSec),
      });
      _interval = setInterval(() => {
        const remaining = calcRemaining();
        const min = Math.floor(remaining / 60000);
        const sec = Math.floor((remaining % 60000) / 1000);
        setArrivedTimer({
          min: min < 10 ? `0${min}` : String(min),
          sec: sec < 10 ? `0${sec}` : String(sec),
        });
      }, 1000);
    } else {
      setArrivedTimer({ min: '05', sec: '00' });
    }
    return () => clearInterval(_interval);
  }, [
    arrivedState,
    acceptedCleanRequest?.status,
    walkThroughState,
    serverTimeOffset,
  ]);

  // Working timer (counts up)
  useEffect(() => {
    if (!cleanStartedState) {
      setWorkingTimer({ hr: '00', min: '00', sec: '00' });
      return;
    }
    const tick = () => {
      const now = new Date(Date.now() + (serverTimeOffset || 0));
      const elapsedMs = Math.max(0, now - new Date(cleanStartedState));
      const totalSeconds = Math.floor(elapsedMs / 1000);
      const hr = Math.floor(totalSeconds / 3600);
      const min = Math.floor((totalSeconds % 3600) / 60);
      const sec = totalSeconds % 60;
      setWorkingTimer({
        hr: hr < 10 ? `0${hr}` : `${hr}`,
        min: min < 10 ? `0${min}` : `${min}`,
        sec: sec < 10 ? `0${sec}` : `${sec}`,
      });
    };
    tick();
    const _interval = setInterval(tick, 1000);
    return () => clearInterval(_interval);
  }, [cleanStartedState, serverTimeOffset]);

  // Request countdown
  const calculateRemainingTime = (startTime) => {
    if (!startTime) return 0;
    const limitMs = 31 * 1000;
    const elapsed = new Date() - new Date(startTime);
    const remaining = limitMs - elapsed;
    return Math.max(0, Math.floor(remaining / 1000));
  };

  useEffect(() => {
    const initialSeconds = calculateRemainingTime(localTimeRequestCameIn);
    setTime({
      sec: initialSeconds < 10 ? `0${initialSeconds}` : `${initialSeconds}`,
    });

    if (initialSeconds <= 0 && localTimeRequestCameIn) {
      dispatch(resetCleanRequest());
      return;
    }
    let _interval;
    if (!acceptedCleanRequest && localTimeRequestCameIn) {
      _interval = setInterval(() => {
        const checkSec = calculateRemainingTime(localTimeRequestCameIn);
        setTime({ sec: checkSec < 10 ? `0${checkSec}` : `${checkSec}` });
        if (checkSec <= 0) {
          clearInterval(_interval);
          dispatch(resetCleanRequest());
        }
      }, 1000);
    }
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        const freshSec = calculateRemainingTime(localTimeRequestCameIn);
        setTime({ sec: freshSec < 10 ? `0${freshSec}` : `${freshSec}` });
        if (freshSec <= 0 && localTimeRequestCameIn) {
          dispatch(resetCleanRequest());
        }
      }
    });
    return () => {
      clearInterval(_interval);
      subscription.remove();
    };
  }, [localTimeRequestCameIn, acceptedCleanRequest, dispatch]);

  useFocusEffect(
    useCallback(() => {
      if (!data && !acceptedCleanRequest) dispatch(getClean());
    }, [dispatch, data, acceptedCleanRequest]),
  );

  const handleAddressPress = () => {
    const address = data?.location;
    if (!address) return;
    const query = encodeURIComponent(address);
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
    });
    Linking.openURL(url).catch(() => {
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${query}`,
      ).catch(() => showToast({ type: 0, message: t('common.error') }));
    });
  };

  const handleAddressLongPress = () => {
    if (!data?.location) return;
    Clipboard.setString(data?.location);
    showToast({ type: 1, message: t('cleanerDashboard.address_copied') });
  };

  const handleAccept = () => {
    clearInterval(timeinterval);
    setTimeinterval(null);
    dispatch(
      acceptClean({ payload: { id: data?.id, status: 1 }, navigation }),
    );
  };

  const showRejectAlert = () => {
    if (rejectMessage != null) {
      Alert.alert(rejectMessage, null, [
        { text: t('common.cancel'), style: 'default' },
        {
          text: t('common.continue'),
          onPress: () =>
            dispatch(
              rejectClean({
                payload: { id: data?.id, status: 2 },
                navigation,
              }),
            ),
          style: 'destructive',
        },
      ]);
    } else {
      dispatch(
        rejectClean({ payload: { id: data?.id, status: 2 }, navigation }),
      );
    }
  };

  const handleGoToChat = () => navigation.navigate('chatroom');

  const mapStyle = [];

  // ── Empty state ─────────────────────────────────────────────────────
  // Rendered instead of the map + sheet when there is nothing to work on.
  if (!hasActiveJob) {
    return (
      <Screen
        edges={['top', 'bottom']}
        style={{ flex: 1, width, height, backgroundColor: palette.background }}>
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 32,
          }}>
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              backgroundColor: palette.surfaceTint,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}>
            <Ionicons
              name="sparkles-outline"
              size={44}
              color={palette.primary}
            />
          </View>

          <Text
            variant="h2"
            align="center"
            style={{ color: palette.textPrimary }}>
            {t('cleanDetails.empty_title', {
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
            {t('cleanDetails.empty_subtitle', {
              defaultValue:
                'When a customer requests a clean in your area, the details will appear here. Make sure you are online to receive requests.',
            })}
          </Text>

          <Button
            label={t('cleanDetails.empty_cta', {
              defaultValue: 'Back to home',
            })}
            onPress={() => navigation.navigate('Home')}
            size="lg"
            fullWidth
            style={{ marginTop: 24, maxWidth: 280 }}
          />
        </View>
      </Screen>
    );
  }

  // ── Active / pending job ────────────────────────────────────────────
  return (
    <Screen edges={['top', 'bottom']} style={{ flex: 1, width, height }}>
      <GestureHandlerRootView style={{ flex: 1, zIndex: 10 }}>
        <Pressable
          onPress={() => Keyboard.dismiss()}
          style={{
            flex: 1,
            position: 'absolute',
            top: 0,
            left: 0,
            height: '100%',
            width: '100%',
          }}>
          {data?.position?.lat && data?.position?.lng && latitude && longitude ? (
            <MapView
              zoomControlEnabled
              zoomEnabled
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 80,
              }}
              region={{
                latitude: data.position.lat,
                longitude: data.position.lng,
                latitudeDelta: 0.0043,
                longitudeDelta: 0.0034,
              }}
              customMapStyle={mapStyle}>
              <Marker
                coordinate={{ latitude, longitude }}
                title={t('home.my_location')}
                description={t('home.marker_description')}
              />
              {acceptedCleanRequest?.status === 1 && latitude && longitude ? (
                <>
                  <Marker
                    coordinate={{
                      latitude: data.position.lat,
                      longitude: data.position.lng,
                    }}
                    title={t('cleanDetails.client_location', {
                      defaultValue: 'Client location',
                    })}
                  />
                  <MapViewDirections
                    strokeColor={palette.primary}
                    strokeWidth={8}
                    timePrecision={'now'}
                    optimizeWaypoints
                    onReady={(result) => {
                      setRouteFailed(false);
                      setDistanceInKm(result?.distance);
                      setTimeDis({
                        min: parseInt(result?.duration).toFixed(),
                        sec: parseInt((result?.duration * 60) % 60).toFixed(),
                      });
                    }}
                    onError={(err) => {
                      console.log('Directions error:', err);
                      setRouteFailed(true);
                    }}
                    precision={'high'}
                    origin={directionsOrigin || { latitude, longitude }}
                    destination={{
                      latitude: data.position.lat,
                      longitude: data.position.lng,
                    }}
                    apikey={GOOGLE_MAPS_APIKEY}
                  />
                </>
              ) : null}
            </MapView>
          ) : null}
        </Pressable>

        <TouchableOpacity
          onPress={() => navigation.navigate('profile')}
          style={{
            position: 'absolute',
            top: 32,
            left: 20,
            width: 50,
            height: 50,
            borderRadius: 25,
            overflow: 'hidden',
            backgroundColor: palette.surfaceTint,
          }}>
          <Image
            source={{ uri: user?.avatar }}
            style={{ height: 50, width: 50, borderRadius: 25 }}
          />
        </TouchableOpacity>

        <BottomSheet
          enableDynamicSizing={false}
          index={1}
          snapPoints={data ? activeSnapPoints : snapPoints}
          onChange={handleSheetChanges}
          backgroundStyle={{ backgroundColor: palette.surface }}
          handleIndicatorStyle={{ backgroundColor: palette.border }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingTop: 20,
              paddingHorizontal: 18,
              paddingBottom: 100,
            }}>
            <View style={{ gap: 4, borderTopWidth: 0 }}>
              {acceptedCleanRequest?.status === 1 && !routeFailed ? (
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 8,
                  }}>
                  {distanceKm == null ? (
                    <Text variant="h3" color="primary">
                      {t('cleanDetails.distance_calculating')}
                    </Text>
                  ) : (
                    <>
                      <Text variant="h3" color="primary">
                        {(() => {
                          const min = parseInt(timeDis?.min || 0, 10);
                          const sec = parseInt(timeDis?.sec || 0, 10);
                          const hours = Math.floor(min / 60);
                          const rem = min % 60;
                          if (hours > 0)
                            return `${hours} hr${
                              hours > 1 ? 's' : ''
                            } ${rem} min`;
                          if (min >= 1)
                            return `${min} min${
                              sec > 0 ? ` ${sec} sec` : ''
                            }`;
                          return `${sec} sec`;
                        })()}
                      </Text>
                      <View
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: 6,
                          backgroundColor: palette.primary,
                        }}
                      />
                      <Text variant="h3" color="primary">
                        {formatDistance(distanceKm)}
                      </Text>
                    </>
                  )}
                </View>
              ) : null}

              <Text variant="h2" align="center">
                {acceptedCleanRequest?.status === 3 && walkThroughState
                  ? t('cleanerDashboard.walk_through_in_progress')
                  : acceptedCleanRequest?.status === 4
                  ? t('cleanerDashboard.cleaning_in_progress')
                  : t('cleanerDashboard.you_have_cleaning_request')}
              </Text>

              <View style={{ gap: 4, borderTopWidth: 0, marginTop: 8 }}>
                {customerUser ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingVertical: 12,
                    }}>
                    <TouchableOpacity onPress={() => setViewerVisible(true)}>
                      <Image
                        style={{
                          height: 50,
                          width: 50,
                          borderRadius: 25,
                          backgroundColor: palette.surfaceTint,
                        }}
                        source={{ uri: customerUser?.avatar }}
                      />
                    </TouchableOpacity>
                    <View style={{ gap: 4, flex: 1 }}>
                      <Text variant="caption" color="textSecondary">
                        {t('cleanerDashboard.customer_name')}
                      </Text>
                      <Text variant="body" weight="semibold" capitalized>
                        {customerUser?.first_name ??
                          customerUser?.name ??
                          'Customer'}
                      </Text>
                      {customerUser?.rating ? (
                        <View
                          style={{
                            flexDirection: 'row',
                            gap: 4,
                            alignItems: 'center',
                          }}>
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Feather
                              key={i}
                              name={'star'}
                              size={14}
                              color={
                                i <= customerUser.rating
                                  ? palette.star
                                  : palette.border
                              }
                            />
                          ))}
                          <Text variant="body" weight="bold">
                            {customerUser.rating}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <ImageView
                      images={[{ uri: customerUser?.avatar }]}
                      imageIndex={0}
                      visible={viewerVisible}
                      onRequestClose={() => setViewerVisible(false)}
                    />
                  </View>
                ) : null}

                <Text variant="caption" color="textSecondary">
                  {t('cleanerDashboard.cleaning_location_address')}
                </Text>
                <TouchableOpacity
                  onPress={handleAddressPress}
                  onLongPress={handleAddressLongPress}
                  activeOpacity={0.7}>
                  <Text
                    variant="body"
                    weight="semibold"
                    style={{ textDecorationLine: 'underline' }}>
                    {data?.location}
                  </Text>
                </TouchableOpacity>
                <Text variant="caption" color="textSecondary">
                  {timeformatter(data?.created_at)}
                </Text>

                {acceptedCleanRequest ? (
                  <>
                    <Text variant="caption" color="textSecondary">
                      {t('cleanerDashboard.accepted_clean_info')}{' '}
                      <Text variant="body" weight="semibold">
                        1
                      </Text>{' '}
                      {t('cleanerDashboard.of_cleaners')}{' '}
                      <Text variant="body" weight="semibold">
                        {data?.cleaners}
                      </Text>
                    </Text>
                    {acceptedCleanRequest?.status === 3 && !walkThroughState ? (
                      <Text variant="caption" color="textSecondary">
                        {t('cleanerDashboard.arrived_timer')}{' '}
                        <Text variant="body" weight="semibold">
                          {arrivedTimerFormatted}
                        </Text>
                      </Text>
                    ) : null}
                    {acceptedCleanRequest?.status === 4 ? (
                      <Text variant="caption" color="textSecondary">
                        {t('cleanerDashboard.work_timer')}{' '}
                        <Text variant="body" weight="semibold">
                          {`${workingTimer.hr}:${workingTimer.min}:${workingTimer.sec}`}
                        </Text>
                      </Text>
                    ) : null}
                    {acceptedCleanRequest?.status === 3 && walkThroughState ? (
                      <Text variant="caption" color="textSecondary">
                        {t('cleanerDashboard.walk_through_timer')}{' '}
                        <Text variant="body" weight="semibold">
                          {`${walkThroughTimer.hr}:${walkThroughTimer.min}:${walkThroughTimer.sec}`}
                        </Text>
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <Text variant="caption" color="textSecondary">
                    {t('cleanDetails.time_remaining')}{' '}
                    <Text variant="body" weight="semibold">
                      {`00:${time.sec}`}
                    </Text>
                  </Text>
                )}
              </View>

              {acceptedCleanRequest ? (
                <Button
                  label={t('cleanerDashboard.chat')}
                  onPress={handleGoToChat}
                  size="lg"
                  fullWidth
                  style={{ marginVertical: 12 }}
                />
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    gap: 12,
                    marginVertical: 12,
                  }}>
                  <Button
                    label={t('cleanerDashboard.accept')}
                    onPress={handleAccept}
                    size="lg"
                    style={{ flex: 1, backgroundColor: palette.success }}
                  />
                  <Button
                    label={t('cleanerDashboard.reject')}
                    onPress={showRejectAlert}
                    size="lg"
                    style={{ flex: 1, backgroundColor: palette.danger }}
                  />
                </View>
              )}

              <CleanDeepDetails />
              <JobSiteBanner />
              <CleanDetailsButtons />
            </View>
          </BottomSheetScrollView>
        </BottomSheet>
      </GestureHandlerRootView>
      <JobSiteDisclosure />
    </Screen>
  );
};

export default CleanDetails;  