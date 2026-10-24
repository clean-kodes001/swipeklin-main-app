// src/screens/dashboard/CleanDetailsButtons.tsx
import React, { useMemo } from 'react';
import { View, Alert, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '@theme';
import { Text, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import useGeofence from '../../hooks/useGeofence';
import type { RootState, AppDispatch } from '../../state/store';
import type { MainStackParamList } from '../../navigation/types';
import {
  arrive,
  start,
  startWalkThrough,
  cancelClean,
  endClean,
  postLocationSample,
} from '../../state/actions/dashboard';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function CleanDetailsButtons() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const walkThrough = useSelector((s: RootState) => s.user.walkThroughState);
  const livePosition = useSelector((s: RootState) => s.user.livePosition);
  const pending = useSelector((s: RootState) => s.user.pending);

  const serviceLocation = useMemo(() => {
    const lat = acceptedClean?.clean?.position?.lat;
    const lng = acceptedClean?.clean?.position?.lng;
    return lat && lng ? { lat, lng } : null;
  }, [acceptedClean?.clean?.position]);

  const { isWithinRange, hasFix } = useGeofence(serviceLocation);

  if (!acceptedClean) return null;

  const sample = (source: 'status_change' | 'heartbeat') => {
    if (!acceptedClean?.id) return;
    dispatch(
      postLocationSample({
        id: acceptedClean.id,
        lat: livePosition?.lat ?? null,
        lng: livePosition?.lng ?? null,
        accuracy_m: livePosition?.accuracy ?? null,
        source,
      }),
    );
  };

  // ── Arrive (status 1 → 3) ───────────────────────────────────────
  const handleArrive = () => {
    sample('status_change');
    dispatch(arrive({ id: acceptedClean.id }));
  };

  // ── Start walk-through (status 3, no walk-through yet) ──────────
  const handleStartWalkThrough = () => {
    dispatch(startWalkThrough({ id: acceptedClean.id }));
  };

  // ── Start cleaning (status 3 → 4) ───────────────────────────────
  const handleStart = () => {
    sample('status_change');
    dispatch(start({ id: acceptedClean.id }));
  };

  // ── Amend ────────────────────────────────────────────────────────
  const handleAmend = () => {
    const data = acceptedClean?.clean;
    if (!data) return;
    navigation.navigate('Amend', {
      data: data as unknown as Record<string, unknown>,
      id: acceptedClean.id,
      status: 10,
    });
  };

  // ── Cancel ──────────────────────────────────────────────────────
  const handleCancel = () => {
    Alert.alert(
      t('cleanerDashboard.cancel_clean_confirm', {
        defaultValue: 'Are you sure you want to cancel this clean request?',
      }),
      undefined,
      [
        { text: t('common.no', { defaultValue: 'No' }), style: 'cancel' },
        {
          text: t('common.yes', { defaultValue: 'Yes' }),
          style: 'destructive',
          onPress: () => {
            dispatch(cancelClean({ id: acceptedClean.id, status: 5 }));
            navigation.navigate('Tabs');
          },
        },
      ],
    );
  };

  // ── End ─────────────────────────────────────────────────────────
  const handleEnd = () => {
    Alert.alert(
      t('cleanerDashboard.end_clean_confirm', {
        defaultValue: 'Are you sure you want to end this clean request?',
      }),
      undefined,
      [
        { text: t('common.no', { defaultValue: 'No' }), style: 'cancel' },
        {
          text: t('common.yes', { defaultValue: 'Yes' }),
          style: 'destructive',
          onPress: () => {
            dispatch(endClean({ id: acceptedClean.id }));
            navigation.navigate('Rate', { id: acceptedClean.id, status: 7 });
          },
        },
      ],
    );
  };

  // ── Render by status ────────────────────────────────────────────
  switch (acceptedClean.status) {
    case 1:
      return (
        <View style={{ gap: spacing.sm }}>
          {!isWithinRange && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: spacing.sm,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: hasFix ? `${colors.danger}14` : colors.surfaceMuted,
              }}
            >
              <Text
                variant="caption"
                style={{
                  color: hasFix ? colors.danger : colors.textMuted,
                  fontSize: 11,
                  fontWeight: '600',
                }}
              >
                {hasFix
                  ? t('cleanerDashboard.not_within_service_area', {
                      defaultValue: 'You are not within the service area.',
                    })
                  : t('cleanerDashboard.locating', { defaultValue: 'Locating you…' })}
              </Text>
            </View>
          )}
          <Button
            label={t('cleanerDashboard.arrive', { defaultValue: "I've arrived" })}
            onPress={handleArrive}
            disabled={!isWithinRange || pending}
            loading={pending}
            size="lg"
          />
          <Button
            label={t('cleanerDashboard.cancel', { defaultValue: 'Cancel job' })}
            variant="ghost"
            onPress={handleCancel}
            disabled={pending}
            size="lg"
          />
        </View>
      );

    case 3:
      return walkThrough ? (
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                label={t('cleanerDashboard.start', { defaultValue: 'Start cleaning' })}
                onPress={handleStart}
                loading={pending}
                disabled={pending}
                size="lg"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label={t('cleanerDashboard.amend', { defaultValue: 'Amend' })}
                variant="outline"
                onPress={handleAmend}
                disabled={pending}
                size="lg"
              />
            </View>
          </View>
          <Button
            label={t('cleanerDashboard.cancel', { defaultValue: 'Cancel job' })}
            variant="ghost"
            onPress={handleCancel}
            disabled={pending}
            size="lg"
          />
        </View>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <Button
            label={t('cleanerDashboard.start_walk_through', {
              defaultValue: 'Start walk-through',
            })}
            onPress={handleStartWalkThrough}
            loading={pending}
            disabled={pending}
            size="lg"
          />
          <Button
            label={t('cleanerDashboard.cancel', { defaultValue: 'Cancel job' })}
            variant="ghost"
            onPress={handleCancel}
            disabled={pending}
            size="lg"
          />
        </View>
      );

    case 4:
      return (
        <View style={{ gap: spacing.sm }}>
          <Button
            label={t('cleanerDashboard.end', { defaultValue: 'End cleaning' })}
            onPress={handleEnd}
            loading={pending}
            disabled={pending}
            size="lg"
          />
          <Button
            label={t('cleanerDashboard.cancel', { defaultValue: 'Cancel job' })}
            variant="ghost"
            onPress={handleCancel}
            disabled={pending}
            size="lg"
          />
        </View>
      );

    default:
      return null;
  }
}