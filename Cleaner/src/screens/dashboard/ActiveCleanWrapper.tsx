// src/screens/dashboard/ActiveCleanWrapper.tsx
import React, { useEffect, useRef } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import { Feather, Ionicons } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Divider } from '@ui';
import { useAppTranslation } from '../../i18n';
import { setLivePosition } from '../../state/slices/userSlice';
import type { RootState, AppDispatch } from '../../state/store';
import type { MainStackParamList } from '../../navigation/types';

import CleanDetails from './CleanDetails';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function ActiveCleanWrapper() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const cleanRequest = useSelector((s: RootState) => s.user.cleanRequest);
  const user = useSelector((s: RootState) => s.user.user);

  const lastFixRef = useRef<{ lat: number; lng: number; time: number }>({
    lat: 0,
    lng: 0,
    time: 0,
  });

  // ── DIAGNOSTIC LOGS ───────────────────────────────────────────────
  console.log('🟢 ActiveCleanWrapper render:', {
    acceptedId: acceptedClean?.id ?? null,
    acceptedStatus: acceptedClean?.status ?? null,
    hasClean: !!acceptedClean?.clean,
    cleanRequestId: cleanRequest?.id ?? null,
  });

  useEffect(() => {
    if (!acceptedClean) return;
    const tracked = [1, 3, 4].includes(acceptedClean.status as number);
    if (!tracked) return;

    let sub: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 10,
          timeInterval: 5000,
        },
        (pos) => {
          const now = Date.now();
          const { latitude, longitude, accuracy } = pos.coords;
          if (accuracy && accuracy > 100) return;
          const dt = now - lastFixRef.current.time;
          if (dt < 3000) return;
          lastFixRef.current = { lat: latitude, lng: longitude, time: now };
          dispatch(
            setLivePosition({
              lat: latitude,
              lng: longitude,
              accuracy: accuracy ?? 100,
              at: now,
            }),
          );
        },
      );
    })();

    return () => {
      sub?.remove();
    };
  }, [acceptedClean, dispatch]);

  // ── If a job is active, delegate to CleanDetails ──────────────────
  if (acceptedClean) {
    return <CleanDetails />;
  }

  // ── Empty state ──────────────────────────────────────────────────
  const isOnline = user?.online === 1;

  const goOnline = () => {
    navigation.navigate('Tabs');
  };

  const jobStats = [
    {
      icon: 'check-circle' as const,
      value: '—',
      label: t('activeClean.completedToday', { defaultValue: 'Completed today' }),
      color: colors.success,
    },
    {
      icon: 'clock' as const,
      value: '—',
      label: t('activeClean.hoursWorked', { defaultValue: 'Hours worked' }),
      color: colors.info,
    },
    {
      icon: 'star' as const,
      value: user?.rating?.toFixed(1) ?? '—',
      label: t('activeClean.rating', { defaultValue: 'Rating' }),
      color: colors.warning,
    },
  ];

  const tips = [
    {
      icon: 'bell' as const,
      title: t('activeClean.tips.stayOnlineTitle', {
        defaultValue: 'Stay online to receive jobs',
      }),
      body: t('activeClean.tips.stayOnlineBody', {
        defaultValue:
          'Go online from the Home tab to be matched with cleaning requests nearby.',
      }),
    },
    {
      icon: 'map-pin' as const,
      title: t('activeClean.tips.locationTitle', {
        defaultValue: 'Keep location on',
      }),
      body: t('activeClean.tips.locationBody', {
        defaultValue:
          'Your location helps us match you with jobs close to you and verify on-site presence.',
      }),
    },
    {
      icon: 'star' as const,
      title: t('activeClean.tips.ratingTitle', {
        defaultValue: 'Great ratings = more jobs',
      }),
      body: t('activeClean.tips.ratingBody', {
        defaultValue:
          'Customers pick highly-rated cleaners first. Be on time and be thorough.',
      }),
    },
  ];

  return (
    <Screen padded={false} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar title={t('activeClean.title', { defaultValue: 'Active job' })} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero: no active job ─────────────────────────── */}
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
            <View
              style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: isOnline
                  ? `${colors.success}14`
                  : colors.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.md,
              }}
            >
              <Feather
                name={isOnline ? 'inbox' : 'moon'}
                size={38}
                color={isOnline ? colors.success : colors.textMuted}
              />
            </View>

            <Text
              variant="h2"
              align="center"
              style={{ marginBottom: spacing.xs, fontSize: 22 }}
            >
              {isOnline
                ? t('activeClean.emptyOnlineTitle', {
                    defaultValue: 'Waiting for your next job',
                  })
                : t('activeClean.emptyOfflineTitle', {
                    defaultValue: "You're offline",
                  })}
            </Text>

            <Text
              variant="body"
              color="textSecondary"
              align="center"
              style={{ lineHeight: 22, marginBottom: spacing.md }}
            >
              {isOnline
                ? t('activeClean.emptyOnlineBody', {
                    defaultValue:
                      "You're online and ready. Your next job will appear here as soon as a customer books you.",
                  })
                : t('activeClean.emptyOfflineBody', {
                    defaultValue:
                      'Go online from the Home tab to start receiving cleaning jobs.',
                  })}
            </Text>

            {/* Status pill */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: spacing.md,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: isOnline
                  ? `${colors.success}14`
                  : colors.surfaceMuted,
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: isOnline ? colors.success : colors.textMuted,
                }}
              />
              <Text
                variant="caption"
                style={{
                  fontWeight: '600',
                  fontSize: 12,
                  color: isOnline ? colors.success : colors.textMuted,
                }}
              >
                {isOnline
                  ? t('activeClean.statusOnline', { defaultValue: 'Online' })
                  : t('activeClean.statusOffline', { defaultValue: 'Offline' })}
              </Text>
            </View>
          </View>

        </Card>

      
        {/* ── Tips ────────────────────────────────────────── */}
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginBottom: spacing.sm,
              marginLeft: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {t('activeClean.tipsHeader', { defaultValue: 'Tips for more jobs' })}
          </Text>
          <Card>
            {tips.map((tip, i) => (
              <View key={i}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: spacing.md,
                    paddingVertical: spacing.md,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: `${colors.primary}0F`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Feather name={tip.icon} size={15} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      variant="bodySmall"
                      style={{ fontWeight: '600', fontSize: 13 }}
                    >
                      {tip.title}
                    </Text>
                    <Text
                      variant="caption"
                      color="textSecondary"
                      style={{ lineHeight: 18, marginTop: 2 }}
                    >
                      {tip.body}
                    </Text>
                  </View>
                </View>
                {i < tips.length - 1 && <Divider />}
              </View>
            ))}
          </Card>
        </View>

        {/* ── Where jobs come from ────────────────────────── */}
        <Card>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: spacing.sm,
            }}
          >
            <Ionicons
              name="information-circle"
              size={16}
              color={colors.textMuted}
              style={{ marginTop: 1 }}
            />
            <Text
              variant="caption"
              color="textMuted"
              style={{ lineHeight: 18, flex: 1, fontSize: 11 }}
            >
              {t('activeClean.howItWorks', {
                defaultValue:
                  'When a customer near you books a cleaning, you will get a notification. Accept it from the Home tab to start the job.',
              })}
            </Text>
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}