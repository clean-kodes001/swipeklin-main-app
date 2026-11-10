// Cleaner/screens/Dashboard/CleanDetails.js
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
  Alert,
  AppState,
  Linking,
  Platform,
  Clipboard,
  Animated as RNAnimated,
  Easing,
  Pressable,
} from 'react-native';

import { colors } from '../../config/colors';
import { showToast } from '../../utils/showToast';
import { getClean } from '../../store/actions/dashboard/getClean';
import { acceptClean } from '../../store/actions/dashboard/acceptClean';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import timeformatter from '../../utils/timeformatter';
import { useDispatch, useSelector } from 'react-redux';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';

import Text from '../../components/Shared/Text';
import Button from '../../components/Shared/Button';

import {
  resetCleanRequest,
  setMessageCount,
} from '../../store/reducer/userSlice';
import { rejectClean } from '../../store/actions/dashboard/rejectClean';

import CleanDeepDetails from './CleanDeepDetails';
import CleanDetailsButtons from './CleanDetailsButtons';
import JobSiteBanner from '../../components/Dashboard/JobSiteBanner';
import JobSiteDisclosure from '../../components/Dashboard/JobSiteDisclosure';

import ImageView from 'react-native-image-viewing';
import {
  Feather,
  FontAwesome,
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

// ───────────────────────────────────────────────────────────────────────────
// Theme palette — single source of truth for every hard-coded colour
// used across the sheet. Reads your existing `useTheme()` hook.
// ───────────────────────────────────────────────────────────────────────────
import { useTheme } from '@theme';

const useThemePalette = () => {
  const { theme, isDark } = useTheme();
  const c = theme?.colors ?? {};
  return {
    isDark,
    // Sheet surfaces
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceAlt: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F5F8'),
    border: c.border ?? c.divider ?? (isDark ? '#2A2E45' : '#E4E4EA'),
    backdrop: c.backdrop ?? (isDark ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.35)'),
    shadowColor: isDark ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.15)',
    // Text
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A8A93'),
    textInverse: c.textInverse ?? '#FFFFFF',
    // Brand + state
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    primarySoft: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    success: c.success ?? '#0CBC87',
    successSoft: c.successSoft ?? (isDark ? '#0E3A2F' : '#DDF5EC'),
    danger: c.danger ?? '#D6293E',
    dangerSoft: c.dangerSoft ?? (isDark ? '#3D1620' : '#FBE5E8'),
    // Brand star — intentionally not themed
    star: '#F8C22E',
    // Walkthrough / active background (used as a soft tint)
    activeTint: c.primary ?? c.brandPrimary ?? '#286AB8',
  };
};

// ───────────────────────────────────────────────────────────────────────────
// DirectionMarker — 3-ring radar pulse + directional arrow.
// Unchanged structurally; accepts a `color` prop that the parent supplies
// from the theme palette.
// ───────────────────────────────────────────────────────────────────────────
export const DirectionMarker = ({
  heading = 0,
  size = 18,
  ringSize = 64,
  ringCount = 3,
  color = '#286AB8',
  ringDuration = 2200,
}) => {
  const [progress, setProgress] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    startRef.current = Date.now() - progress * ringDuration;

    const FPS = 30;
    const stepMs = 1000 / FPS;

    const id = setInterval(() => {
      const elapsed = Date.now() - startRef.current;
      const p = (elapsed % ringDuration) / ringDuration;
      setProgress(p);
    }, stepMs);

    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ringDuration]);

  const stagger = 1 / ringCount;

  return (
    <View
      style={{
        width: ringSize,
        height: ringSize,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {Array.from({ length: ringCount }).map((_, i) => {
        const p = (progress - i * stagger + 1) % 1;
        const scale = 0.3 + p * 0.7;

        let opacity = 0;
        if (p < 0.15) opacity = (p / 0.15) * 0.6;
        else if (p < 0.7) opacity = 0.6 - ((p - 0.15) / 0.55) * 0.35;
        else opacity = 0.25 * (1 - (p - 0.7) / 0.3);

        return (
          <View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              borderWidth: 2,
              borderColor: color,
              backgroundColor: `${color}1F`,
              opacity,
              transform: [{ scale }],
            }}
          />
        );
      })}

      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          borderWidth: 2.5,
          borderColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ rotate: `${heading}deg` }],
          shadowColor: color,
          shadowOpacity: 0.5,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 0 },
          elevation: 3,
        }}
      >
        <Ionicons
          name="caret-up"
          size={size * 0.7}
          color="#FFFFFF"
          style={{ marginTop: -1 }}
        />
      </View>
    </View>
  );
};

const CleanDetails = ({
  latitude,
  longitude,
  rejectMessage,
  hideAvatar = false,
}) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const palette = useThemePalette();

  const acceptedCleanRequest = useSelector((s) => s.user.acceptedCleanRequest);
  const messageCount = useSelector((s) => s.user.messageCount ?? 0);
  const cleanRequestFromStore = useSelector((s) => s.user.cleanRequest);

  const data =
    cleanRequestFromStore ??
    acceptedCleanRequest?.clean ??
    acceptedCleanRequest ??
    null;

  const customerUser =
    data?.clean?.user ??
    data?.user ??
    acceptedCleanRequest?.clean?.user ??
    null;

  const [viewerVisible, setViewerVisible] = useState(false);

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

    Clipboard.setString(data.location);

    showToast({
      type: 1,
      message: t('cleanerDashboard.address_copied'),
    });
  };

  const {
    user,
    activeAmend,
    localTimeRequestCameIn,
    arrivedState,
    serverTimeOffset,
    cleanStartedState,
  } = useSelector((s) => s.user);

  const [time, setTime] = useState({ min: '00', sec: '30' });
  const [workingTimer, setWorkingTimer] = useState({});
  const [timeinterval, setTimeinterval] = useState(null);
  const [arrivedTimer, setArrivedTimer] = useState({ min: '05', sec: '00' });
  const arrivedTimerFormatted = `${arrivedTimer.min}:${arrivedTimer.sec}`;

  const [walkThroughTimer, setWalkThroughTimer] = useState({
    hr: '00',
    min: '00',
    sec: '00',
  });
  const [
    walkThroughTimerTimeinterval,
    setWalkThroughTimerTimeinterval,
  ] = useState(null);

  const walkThroughState = data?.images_time?.start;

  useEffect(() => {
    if (!walkThroughState) {
      setWalkThroughTimer({ hr: '00', min: '00', sec: '00' });
      return;
    }

    const date = new Date(walkThroughState);
    if (isNaN(date.getTime())) {
      setWalkThroughTimer({ hr: '00', min: '00', sec: '00' });
      return;
    }

    const elapsed = new Date() - date;
    const hr = Math.floor((elapsed / (1000 * 60 * 60)) % 24);
    const min = Math.floor((elapsed / (1000 * 60)) % 60);
    const sec = Math.floor((elapsed / 1000) % 60);

    setWalkThroughTimer({
      hr: hr < 10 ? `0${hr}` : String(hr),
      min: min < 10 ? `0${min}` : String(min),
      sec: sec < 10 ? `0${sec}` : String(sec),
    });
  }, [walkThroughState]);

  const activeSnapPoints = useMemo(() => ['45%', '75%', '100%'], []);
  const snapPoints = useMemo(() => [210, 210], []);

  const handleSheetChanges = useCallback((index) => {}, []);

  const renderBackdrop = useCallback(
    (props) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={2}
        disappearsOnIndex={1}
        pressBehavior="none"
        opacity={0.5}
      />
    ),
    [],
  );

  const showRejectAlert = () => {
    if (rejectMessage != null) {
      Alert.alert(rejectMessage, null, [
        { text: t('common.cancel'), style: 'default' },
        {
          text: t('common.continue'),
          onPress: handleReject,
          style: 'destructive',
        },
      ]);
    } else {
      handleReject();
    }
  };

  const handleReject = () => {
    const payload = { id: data?.id, status: 2 };
    dispatch(rejectClean({ payload, navigation }));
  };

  const handleAccept = () => {
    if (timeinterval) {
      clearInterval(timeinterval);
      setTimeinterval(null);
    }
    const payload = { id: data?.id, status: 1 };
    dispatch(acceptClean({ payload, navigation }));
  };

  useEffect(() => {
    let interval = null;

    if (!walkThroughState) {
      setWalkThroughTimer({ hr: '00', min: '00', sec: '00' });
    } else {
      interval = setInterval(() => {
        const deviceNow = new Date().getTime();
        const adjustedNow = deviceNow + (serverTimeOffset || 0);

        let elapsed =
          adjustedNow - new Date(walkThroughState).getTime();
        if (elapsed < 0) elapsed = 0;

        const hr = Math.floor((elapsed / (1000 * 60 * 60)) % 24);
        const min = Math.floor((elapsed / (1000 * 60)) % 60);
        const sec = Math.floor((elapsed / 1000) % 60);

        setWalkThroughTimer({
          hr: hr < 10 ? `0${hr}` : `${hr}`,
          min: min < 10 ? `0${min}` : `${min}`,
          sec: sec < 10 ? `0${sec}` : `${sec}`,
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [walkThroughState, serverTimeOffset]);

  useEffect(() => {
    let interval = null;

    if (
      arrivedState &&
      acceptedCleanRequest?.status === 3 &&
      !walkThroughState
    ) {
      const calcRemaining = () => {
        const adjustedNow =
          new Date().getTime() + (serverTimeOffset || 0);
        const start = new Date(arrivedState).getTime();
        const limitMs = 5 * 60 * 1000;
        let remaining = limitMs - (adjustedNow - start);
        if (remaining < 0) remaining = 0;
        if (remaining > limitMs) remaining = limitMs;
        return remaining;
      };

      const updateArrivedTimer = (remaining) => {
        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        setArrivedTimer({
          min: minutes < 10 ? `0${minutes}` : `${minutes}`,
          sec: seconds < 10 ? `0${seconds}` : `${seconds}`,
        });
      };

      updateArrivedTimer(calcRemaining());
      interval = setInterval(
        () => updateArrivedTimer(calcRemaining()),
        1000,
      );
    } else {
      setArrivedTimer({ min: '05', sec: '00' });
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [
    arrivedState,
    acceptedCleanRequest?.status,
    walkThroughState,
    serverTimeOffset,
  ]);

  const handleGoToChat = () => {
    dispatch(setMessageCount(0));
    navigation.navigate('chatroom');
  };

  useEffect(() => {
    if (!cleanStartedState) {
      setWorkingTimer({ hr: '00', min: '00', sec: '00' });
      return;
    }

    const tick = () => {
      const now = new Date(Date.now() + (serverTimeOffset || 0));
      const elapsedMs = Math.max(
        0,
        now.getTime() - new Date(cleanStartedState).getTime(),
      );
      const total = Math.floor(elapsedMs / 1000);
      const hr = Math.floor(total / 3600);
      const min = Math.floor((total % 3600) / 60);
      const sec = total % 60;
      setWorkingTimer({
        hr: hr < 10 ? `0${hr}` : `${hr}`,
        min: min < 10 ? `0${min}` : `${min}`,
        sec: sec < 10 ? `0${sec}` : `${sec}`,
      });
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [cleanStartedState, serverTimeOffset]);

  const calculateRemainingTime = (startTime) => {
    if (!startTime) return 0;
    const remaining = 31 * 1000 - (new Date() - new Date(startTime));
    return Math.max(0, Math.floor(remaining / 1000));
  };

  useEffect(() => {
    const initial = calculateRemainingTime(localTimeRequestCameIn);
    setTime({ sec: initial < 10 ? `0${initial}` : String(initial) });

    if (initial <= 0 && localTimeRequestCameIn) {
      dispatch(resetCleanRequest());
      return;
    }

    let interval = null;
    if (!acceptedCleanRequest && localTimeRequestCameIn) {
      interval = setInterval(() => {
        const remaining = calculateRemainingTime(localTimeRequestCameIn);
        setTime({ sec: remaining < 10 ? `0${remaining}` : String(remaining) });
        if (remaining <= 0) {
          clearInterval(interval);
          dispatch(resetCleanRequest());
        }
      }, 1000);
    }

    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        const fresh = calculateRemainingTime(localTimeRequestCameIn);
        setTime({ sec: fresh < 10 ? `0${fresh}` : String(fresh) });
        if (fresh <= 0 && localTimeRequestCameIn) {
          dispatch(resetCleanRequest());
        }
      }
    });

    return () => {
      if (interval) clearInterval(interval);
      subscription.remove();
    };
  }, [localTimeRequestCameIn, acceptedCleanRequest, dispatch]);

  useFocusEffect(
    useCallback(() => {
      if (!data && !acceptedCleanRequest) dispatch(getClean());
    }, [dispatch, data, acceptedCleanRequest]),
  );

  const screenKey =
    acceptedCleanRequest?.id ?? data?.id ?? 'clean-details';

  return (
    <View
      key={screenKey}
      pointerEvents="box-none"
      style={StyleSheet.absoluteFillObject}
    >
      <GestureHandlerRootView
        pointerEvents="box-none"
        style={StyleSheet.absoluteFillObject}
      >
        {!hideAvatar && (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              top: 18,
              left: 0,
              right: 0,
              alignItems: 'center',
              zIndex: 5,
            }}
          >
            <TouchableOpacity
              onPress={() => navigation.navigate('profile')}
              activeOpacity={0.85}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingLeft: 4,
                paddingRight: 14,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: palette.surface,
                shadowColor: palette.shadowColor,
                shadowOpacity: 0.6,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 3 },
                elevation: 4,
                marginTop: 19,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  overflow: 'hidden',
                  backgroundColor: palette.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {user?.avatar ? (
                  <Image
                    style={{ width: 34, height: 34 }}
                    source={{ uri: user.avatar }}
                  />
                ) : (
                  <Text
                    fontType="roboto"
                    semibold
                    style={{ fontSize: 13, color: palette.primary }}
                  >
                    {(user?.first_name?.[0] ?? '?').toUpperCase()}
                  </Text>
                )}
              </View>

              <Text
                fontType="roboto"
                semibold
                numberOfLines={1}
                style={{
                  fontSize: 13,
                  color: palette.textPrimary,
                  maxWidth: 160,
                }}
              >
                {`Hi, ${user?.first_name ?? user?.name ?? 'there'}`}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <BottomSheet
          enableDynamicSizing={false}
          index={0}
          style={{ backgroundColor: 'transparent' }}
          snapPoints={data ? activeSnapPoints : snapPoints}
          onChange={handleSheetChanges}
          backdropComponent={renderBackdrop}
          // Theme the sheet itself
          backgroundStyle={{ backgroundColor: palette.surface }}
          handleIndicatorStyle={{ backgroundColor: palette.border }}
        >
          <BottomSheetScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.mainContainer}
          >
            {data ? (
              <View style={[styles.detailsItem, { borderTopWidth: 0, gap: 4 }]}>
                <Text
                  color={palette.textPrimary}
                  fontType="roboto"
                  semibold
                  center
                  style={{ fontSize: 20 }}
                >
                  {acceptedCleanRequest?.status === 3 && walkThroughState
                    ? t('cleanerDashboard.walk_through_in_progress')
                    : acceptedCleanRequest?.status === 4
                    ? t('cleanerDashboard.cleaning_in_progress')
                    : t('cleanerDashboard.you_have_cleaning_request')}
                </Text>

                <View style={[styles.detailsItem, { borderTopWidth: 0, gap: 4 }]}>
                  {customerUser ? (
                    <View
                      style={[
                        styles.detailsItem,
                        {
                          borderTopWidth: 0,
                          gap: 12,
                          flexDirection: 'row',
                          alignItems: 'center',
                        },
                      ]}
                    >
                      <TouchableOpacity onPress={() => setViewerVisible(true)}>
                        <Image
                          style={{
                            height: 50,
                            width: 50,
                            borderRadius: 25,
                            backgroundColor: palette.surfaceAlt,
                          }}
                          source={
                            customerUser?.avatar
                              ? { uri: customerUser.avatar }
                              : undefined
                          }
                        />
                      </TouchableOpacity>

                      <View style={{ gap: 4, flex: 1 }}>
                        <Text
                          color={palette.textSecondary}
                          fontType="roboto"
                          style={{ fontSize: 12 }}
                        >
                          {t('cleanerDashboard.customer_name')}
                        </Text>

                        <Text
                          color={palette.textPrimary}
                          fontType="roboto"
                          capitalized
                          semibold
                          style={{ fontSize: 16 }}
                        >
                          {customerUser?.first_name ??
                            customerUser?.name ??
                            'Customer'}
                        </Text>

                        {customerUser?.rating ? (
                          <View
                            style={{
                              alignItems: 'center',
                              flexDirection: 'row',
                              gap: 4,
                            }}
                          >
                            <View
                              style={{
                                flexDirection: 'row',
                                gap: 2,
                                alignItems: 'center',
                              }}
                            >
                              {[1, 2, 3, 4, 5].map((index) => (
                                <View key={index}>
                                  <FontAwesome
                                    style={{ color: palette.star }}
                                    name={
                                      index <= customerUser?.rating
                                        ? 'star'
                                        : 'star-o'
                                    }
                                    size={18}
                                  />
                                </View>
                              ))}
                            </View>

                            <Text
                              fontType="roboto"
                              bold
                              color={palette.textPrimary}
                              style={{ fontSize: 20 }}
                            >
                              {customerUser?.rating}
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

                  <Text
                    color={palette.textSecondary}
                    fontType="roboto"
                    style={{ fontSize: 12 }}
                  >
                    {t('cleanerDashboard.cleaning_location_address')}
                  </Text>

                  <TouchableOpacity
                    onPress={handleAddressPress}
                    onLongPress={handleAddressLongPress}
                    activeOpacity={0.7}
                  >
                    <Text
                      color={palette.textPrimary}
                      fontType="roboto"
                      semibold
                      style={{
                        fontSize: 16,
                        textDecorationLine: 'underline',
                      }}
                    >
                      {data?.location}
                    </Text>
                  </TouchableOpacity>

                  <Text
                    color={palette.textSecondary}
                    fontType="roboto"
                    style={{ fontSize: 12 }}
                  >
                    {timeformatter(data?.created_at)}
                  </Text>

                  {acceptedCleanRequest ? (
                    <>
                      <Text
                        color={palette.textSecondary}
                        fontType="roboto"
                        style={{ fontSize: 12 }}
                      >
                        {t('cleanerDashboard.accepted_clean_info')}{' '}
                        <Text
                          color={palette.textPrimary}
                          fontType="roboto"
                          semibold
                          style={{ fontSize: 16 }}
                        >
                          1{' '}
                        </Text>
                        of{' '}
                        <Text
                          color={palette.textPrimary}
                          fontType="roboto"
                          semibold
                          style={{ fontSize: 16 }}
                        >
                          {data?.cleaners}{' '}
                        </Text>
                        {t('cleanerDashboard.of_cleaners')}
                      </Text>

                      {acceptedCleanRequest?.status === 3 && !walkThroughState ? (
                        <Text
                          color={palette.textSecondary}
                          fontType="roboto"
                          style={{ fontSize: 12 }}
                        >
                          {t('cleanerDashboard.arrived_timer')}{' '}
                          <Text
                            color={palette.textPrimary}
                            fontType="roboto"
                            semibold
                            style={{ fontSize: 16 }}
                          >
                            {arrivedTimerFormatted}
                          </Text>
                        </Text>
                      ) : null}

                      {acceptedCleanRequest?.status === 4 ? (
                        <Text
                          color={palette.textSecondary}
                          fontType="roboto"
                          style={{ fontSize: 12 }}
                        >
                          {t('cleanerDashboard.work_timer')}{' '}
                          <Text
                            color={palette.textPrimary}
                            fontType="roboto"
                            semibold
                            style={{ fontSize: 16 }}
                          >
                            {`${workingTimer.hr}:${workingTimer.min}:${workingTimer.sec}`}
                          </Text>
                        </Text>
                      ) : null}

                      {acceptedCleanRequest?.status === 3 && walkThroughState ? (
                        <Text
                          color={palette.textSecondary}
                          fontType="roboto"
                          style={{ fontSize: 12 }}
                        >
                          {t('cleanerDashboard.walk_through_timer')}{' '}
                          <Text
                            color={palette.textPrimary}
                            fontType="roboto"
                            semibold
                            style={{ fontSize: 16 }}
                          >
                            {`${walkThroughTimer.hr}:${walkThroughTimer.min}:${walkThroughTimer.sec}`}
                          </Text>
                        </Text>
                      ) : null}

                      {((acceptedCleanRequest?.clean?.clean_amend &&
                        acceptedCleanRequest?.clean?.clean_amend?.status !== 0) ||
                        (activeAmend && activeAmend?.status !== 0)) && (
                        <Text
                          color={palette.primary}
                          fontType="roboto"
                          semibold
                          style={{ fontSize: 16 }}
                        >
                          {acceptedCleanRequest?.clean?.clean_amend?.status === 1 ||
                          activeAmend?.status === 1
                            ? t('cleanerDashboard.amend_accepted')
                            : acceptedCleanRequest?.clean?.clean_amend?.status === 2 ||
                              activeAmend?.status === 2
                            ? t('cleanerDashboard.amend_rejected')
                            : null}
                        </Text>
                      )}
                    </>
                  ) : (
                    <Text
                      color={palette.textSecondary}
                      fontType="roboto"
                      style={{ fontSize: 12 }}
                    >
                      {t('cleanDetails.time_remaining')}{' '}
                      <Text
                        color={palette.textPrimary}
                        fontType="roboto"
                        semibold
                        style={{ fontSize: 16 }}
                      >
                        {`00:${time.sec}`}
                      </Text>
                    </Text>
                  )}
                </View>

                {acceptedCleanRequest ? (
                  <Pressable
                    onPress={handleGoToChat}
                    style={{
                      height: 52,
                      width: '100%',
                      borderRadius: 8,
                      marginVertical: 16,
                      backgroundColor: palette.primary,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <Feather
                      name="message-circle"
                      size={18}
                      color={palette.textInverse}
                    />
                    <Text
                      fontType="roboto"
                      semibold
                      style={{
                        fontSize: 15,
                        color: palette.textInverse,
                        letterSpacing: -0.1,
                      }}
                    >
                      {t('cleanerDashboard.chat')}
                    </Text>
                    {messageCount > 0 && (
                      <View
                        style={{
                          backgroundColor: palette.textInverse,
                          minWidth: 20,
                          height: 20,
                          borderRadius: 10,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 5,
                        }}
                      >
                        <Text
                          fontType="roboto"
                          bold
                          style={{
                            fontSize: 11,
                            color: palette.primary,
                          }}
                        >
                          {messageCount > 99 ? '99+' : messageCount}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                ) : (
                  <View style={styles.btnContainer}>
                    <Button
                      text={t('cleanerDashboard.accept')}
                      pressed={handleAccept}
                      height={52}
                      style={{
                        width: '47%',
                        backgroundColor: palette.success,
                        borderRadius: 8,
                        marginVertical: 16,
                      }}
                    />
                    <Button
                      text={t('cleanerDashboard.reject')}
                      pressed={showRejectAlert}
                      height={52}
                      style={{
                        width: '47%',
                        backgroundColor: palette.danger,
                        borderRadius: 8,
                        marginVertical: 16,
                      }}
                    />
                  </View>
                )}

                <CleanDeepDetails />
                <JobSiteBanner />
                <CleanDetailsButtons />
              </View>
            ) : (
              <View style={{ borderTopWidth: 0, gap: 4 }}>
                <Text
                  color={palette.textPrimary}
                  fontType="roboto"
                  semibold
                  center
                  style={{ fontSize: 20 }}
                >
                  {t('cleanerDashboard.active_requests_placeholder')}
                </Text>
              </View>
            )}
          </BottomSheetScrollView>
        </BottomSheet>
      </GestureHandlerRootView>

      <View pointerEvents="box-none" style={StyleSheet.absoluteFillObject}>
        <JobSiteDisclosure />
      </View>
    </View>
  );
};

export default CleanDetails;

const styles = StyleSheet.create({
  mainContainer: {
    paddingTop: 20,
    paddingHorizontal: 18,
  },

  detailsItem: {
    gap: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#00000014', // subtle — safe in both modes; theme override on the sheet covers it
  },

  btnContainer: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
  },
});