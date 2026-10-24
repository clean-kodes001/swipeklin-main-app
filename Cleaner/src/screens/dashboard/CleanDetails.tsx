// src/screens/dashboard/CleanDetails.tsx
import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Feather, Ionicons } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, Avatar, Card, Divider, Pill } from '@ui';
import { useAppTranslation } from '../../i18n';
import { useCountdownTimer } from '../../hooks/useCountdownTimer';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { calcTime } from '../../lib/timeformatter';
import type { RootState } from '../../state/store';
import type { MainStackParamList } from '../../navigation/types';

import CleanDetailsButtons from './CleanDetailsButtons';
import CleanDeepDetails from './CleanDeepDetails';
import JobSiteBanner from './JobSiteBanner';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function CleanDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const user = useSelector((s: RootState) => s.user.user);
  const arrivedState = useSelector((s: RootState) => s.user.arrivedState);
  const cleanStartedState = useSelector((s: RootState) => s.user.cleanStartedState);
  const walkThrough = useSelector((s: RootState) => s.user.walkThroughState);

  const mapRef = useRef<MapView>(null);
  const clean = acceptedClean?.clean;
  const customer = clean?.user;
  const target = clean?.position;

  // Arrived timer (5-minute window)
  const arrivedTimer = useCountdownTimer({
    startTime: arrivedState,
    durationMinutes: 5,
    enabled: acceptedClean?.status === 3 && !walkThrough,
    timerName: 'Arrived',
  });

  // Work timer (counts UP from t4)
  const workElapsed = useMemo(() => {
    if (!cleanStartedState || acceptedClean?.status !== 4) return null;
    const diff = Math.max(
      0,
      Math.floor((Date.now() - new Date(cleanStartedState).getTime()) / 1000),
    );
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }, [cleanStartedState, acceptedClean?.status]);

  const handleOpenAddress = () => {
    if (!clean?.location) return;
    const query = encodeURIComponent(clean.location);
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
    });
    if (url) {
      Linking.openURL(url).catch(() =>
        Linking.openURL(`https://google.com/maps/search/?api=1&query=${query}`),
      );
    }
  };

  if (!acceptedClean || !clean) {
    return (
      <Screen padded>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="inbox" size={40} color={colors.textMuted} />
          <Text variant="title" style={{ marginTop: spacing.md }}>
            {t('cleanerDashboard.active_requests_placeholder', {
              defaultValue: 'No active job right now',
            })}
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false} edges={['top']}>
      {/* ── Map ──────────────────────────────────────────── */}
      <View style={{ height: 280, position: 'relative' }}>
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          initialRegion={
            target
              ? {
                  latitude: target.lat,
                  longitude: target.lng,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }
              : {
                  latitude: 43.6489,
                  longitude: -79.3816,
                  latitudeDelta: 0.02,
                  longitudeDelta: 0.02,
                }
          }
          showsUserLocation
          showsMyLocationButton={false}
          rotateEnabled={false}
          pitchEnabled={false}
        >
          {target && (
            <Marker coordinate={{ latitude: target.lat, longitude: target.lng }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderColor: '#FFFFFF',
                }}
              >
                <Feather name="home" size={16} color="#FFFFFF" />
              </View>
            </Marker>
          )}
        </MapView>

        {/* Profile chip over the map */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Tabs')}
          style={{
            position: 'absolute',
            top: insets.top + spacing.sm,
            left: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            paddingVertical: 4,
            paddingLeft: 4,
            paddingRight: spacing.sm,
            borderRadius: 20,
            gap: 6,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.15,
            shadowRadius: 6,
            elevation: 4,
          }}
        >
          <Avatar
            name={`${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim() || 'C'}
            uri={user?.avatar ?? undefined}
            size={28}
          />
          <Text variant="bodySmall" style={{ fontWeight: '600', fontSize: 12 }}>
            {user?.first_name ?? 'Cleaner'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Job card ──────────────────────────────────────── */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: insets.bottom + 100,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Status header */}
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor:
                  acceptedClean.status === 4 ? colors.info
                  : acceptedClean.status === 3 ? colors.warning
                  : colors.primary,
              }}
            />
            <Text variant="h3">
              {acceptedClean.status === 4
                ? t('cleanerDashboard.cleaning_in_progress', { defaultValue: 'Cleaning in progress' })
                : acceptedClean.status === 3
                ? walkThrough
                  ? t('cleanerDashboard.walk_through_in_progress', {
                      defaultValue: 'Walk-through in progress',
                    })
                  : t('cleanerDashboard.arrived', { defaultValue: 'Arrived' })
                : t('cleanerDashboard.en_route', { defaultValue: 'On the way' })}
            </Text>
          </View>

          {/* Live timer row */}
          <View style={{ flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm }}>
            {acceptedClean.status === 3 && !walkThrough && arrivedTimer.isRunning && (
              <Text variant="caption" color="textMuted">
                {t('cleanerDashboard.arrived_timer', { defaultValue: 'Arrived timer' })}{' '}
                <Text style={{ color: colors.warning, fontWeight: '700' }}>
                  {arrivedTimer.formatted}
                </Text>
              </Text>
            )}
            {acceptedClean.status === 4 && workElapsed && (
              <Text variant="caption" color="textMuted">
                {t('cleanerDashboard.work_timer', { defaultValue: 'Work timer' })}{' '}
                <Text style={{ color: colors.primary, fontWeight: '700' }}>
                  {workElapsed}
                </Text>
              </Text>
            )}
          </View>
        </View>

        <JobSiteBanner />

        {/* Customer card */}
        {customer && (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: colors.surfaceMuted,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text variant="title" color="textSecondary">
                  {(customer.first_name ?? 'C')[0].toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="textMuted">
                  {t('cleanerDashboard.customer_name', { defaultValue: 'Customer' })}
                </Text>
                <Text variant="title" numberOfLines={1}>
                  {customer.first_name} {customer.last_name}
                </Text>
                {customer.rating != null && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
                    <Ionicons name="star" size={11} color="#FFB800" />
                    <Text variant="caption" color="textSecondary">
                      {customer.rating.toFixed(1)}
                    </Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('ChatRoom')}
                activeOpacity={0.8}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: `${colors.primary}14`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather name="message-circle" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* Address card */}
        <Card>
          <TouchableOpacity onPress={handleOpenAddress} activeOpacity={0.75}>
            <Text variant="caption" color="textMuted" style={{ marginBottom: 6 }}>
              {t('cleanerDashboard.cleaning_location_address', {
                defaultValue: 'Cleaning address',
              })}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <Feather name="map-pin" size={16} color={colors.primary} style={{ marginTop: 2 }} />
              <Text
                variant="body"
                style={{
                  flex: 1,
                  lineHeight: 22,
                  textDecorationLine: 'underline',
                  fontWeight: '600',
                }}
              >
                {clean.location}
              </Text>
            </View>
          </TouchableOpacity>
        </Card>

        {/* Pay + duration row */}
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Card style={{ flex: 1 }}>
            <Text variant="caption" color="textMuted">
              {t('cleanerDashboard.estimated_pay', { defaultValue: 'Your pay' })}
            </Text>
            <Text variant="h2" color="primary" style={{ marginTop: 2 }}>
              {formatCurrency(
                clean.estimated_clean_duration_amount ?? clean.amount_earned ?? 0,
                clean.country?.currency ?? 'CAD $',
              )}
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text variant="caption" color="textMuted">
              {t('cleanerDashboard.estimated_time', { defaultValue: 'Duration' })}
            </Text>
            <Text variant="h2" style={{ marginTop: 2 }}>
              {clean.duration ? calcTime(clean.duration) : '—'}
            </Text>
          </Card>
        </View>

        <Divider />

        {/* Deep details: rooms + extras + photos */}
        <CleanDeepDetails />
      </ScrollView>

      {/* Sticky action buttons */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: Math.max(insets.bottom, spacing.md),
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.divider,
        }}
      >
        <CleanDetailsButtons />
      </View>
    </Screen>
  );
}