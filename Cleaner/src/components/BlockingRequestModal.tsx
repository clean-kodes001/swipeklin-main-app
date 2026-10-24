
// src/components/BlockingRequestModal.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@theme';
import { Text, Button, Pill, Divider } from '@ui';
import { useAppTranslation } from '../i18n';
import type { RootState, AppDispatch } from '../state/store';
import { useCountdownTimer } from '../hooks/useCountdownTimer';
import { acceptClean, rejectClean } from '../state/actions/dashboard';
import { formatCurrency } from '../lib/format';
import { calcTime } from '../lib/timeformatter';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Props {
  onAccepted?: (id: string) => void;
  onRejected?: () => void;
}

export default function BlockingRequestModal({ onAccepted, onRejected }: Props) {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const cleanRequest = useSelector((s: RootState) => s.user.cleanRequest);
  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);

  const [actionTaken, setActionTaken] = useState(false);

  const visible = !!cleanRequest && !acceptedClean;

  const timer = useCountdownTimer({
    startTime: cleanRequest?.created_at,
    durationMinutes: 0.5,
    enabled: visible,
    timerName: 'IncomingRequest',
    onExpire: () => {
      // Timed out — silently drop the request (demo)
      dispatch({ type: 'user/setCleanRequest', payload: null });
    },
  });

  useEffect(() => {
    if (!visible) setActionTaken(false);
  }, [visible]);

  if (!cleanRequest) return null;

  const clean = cleanRequest.clean;
  const customer = clean?.user;
  const address = clean?.location ?? '';
  const pay = clean?.estimated_clean_duration_amount ?? 0;
  const currency = clean?.country?.currency ?? 'CAD $';
  const rooms = [
    clean?.bedrooms ? `${clean.bedrooms} bd` : null,
    clean?.washrooms ? `${clean.washrooms} ba` : null,
    clean?.kitchens ? `${clean.kitchens} kit` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleAccept = async () => {
    setActionTaken(true);
    await dispatch(acceptClean({ id: cleanRequest.id }));
    if (onAccepted) onAccepted(cleanRequest.id);
  };

  const handleReject = async () => {
    setActionTaken(true);
    await dispatch(rejectClean({ id: cleanRequest.id }));
    if (onRejected) onRejected();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            height: SCREEN_HEIGHT * 0.78,
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            paddingTop: spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          }}
        >
          {/* Handle */}
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.borderStrong,
              alignSelf: 'center',
              marginBottom: spacing.md,
            }}
          />

          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              paddingBottom: spacing.xl,
            }}
            showsVerticalScrollIndicator={false}
          >
            {/* Timer pill */}
            <View
              style={{
                alignSelf: 'center',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: spacing.md,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: `${colors.primary}14`,
                marginBottom: spacing.md,
              }}
            >
              <Feather name="clock" size={13} color={colors.primary} />
              <Text
                variant="caption"
                color="primary"
                style={{ fontWeight: '700', fontSize: 12 }}
              >
                {t('cleanDetails.time_remaining', {
                  defaultValue: 'Time to accept',
                })}{' '}
                {timer.formatted}
              </Text>
            </View>

            <Text variant="h2" align="center" style={{ marginBottom: spacing.sm }}>
              {t('cleanerDashboard.you_have_cleaning_request', {
                defaultValue: 'You have a cleaning request',
              })}
            </Text>

            <Text
              variant="body"
              color="textSecondary"
              align="center"
              style={{ marginBottom: spacing.lg, lineHeight: 22 }}
            >
              {clean?.clean_type?.name ?? 'Cleaning'}
              {rooms ? ` · ${rooms}` : ''}
            </Text>

            {/* Customer */}
            {customer && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  marginBottom: spacing.md,
                }}
              >
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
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
              </View>
            )}

            {/* Address */}
            <View style={{ marginBottom: spacing.md }}>
              <Text variant="caption" color="textMuted" style={{ marginBottom: 4 }}>
                {t('cleanerDashboard.cleaning_location_address', {
                  defaultValue: 'Cleaning address',
                })}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                <Feather name="map-pin" size={14} color={colors.primary} style={{ marginTop: 2 }} />
                <Text variant="bodySmall" style={{ flex: 1, lineHeight: 20 }}>
                  {address || '—'}
                </Text>
              </View>
            </View>

            <Divider />

            {/* Pay + duration */}
            <View
              style={{
                flexDirection: 'row',
                gap: spacing.md,
                paddingVertical: spacing.md,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="textMuted">
                  {t('cleanerDashboard.estimated_pay', { defaultValue: 'Estimated pay' })}
                </Text>
                <Text variant="h3" color="primary" style={{ marginTop: 2 }}>
                  {formatCurrency(pay, currency)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="textMuted">
                  {t('cleanerDashboard.estimated_time', { defaultValue: 'Estimated time' })}
                </Text>
                <Text variant="h3" style={{ marginTop: 2 }}>
                  {clean?.duration ? calcTime(clean.duration) : '—'}
                </Text>
              </View>
            </View>

            {/* Note */}
            {clean?.notes ? (
              <>
                <Divider />
                <View style={{ paddingVertical: spacing.md }}>
                  <Text variant="caption" color="textMuted" style={{ marginBottom: 4 }}>
                    {t('cleanerDashboard.note', { defaultValue: 'Note' })}
                  </Text>
                  <Text variant="bodySmall" color="textSecondary" style={{ lineHeight: 20 }}>
                    {clean.notes}
                  </Text>
                </View>
              </>
            ) : null}
          </ScrollView>

          {/* Action buttons pinned */}
          <View
            style={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.sm,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
            }}
          >
            {actionTaken ? (
              <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text variant="caption" color="textMuted" style={{ marginTop: 6 }}>
                  {t('common.please_wait', { defaultValue: 'Please wait…' })}
                </Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Button
                    label={t('cleanerDashboard.reject', { defaultValue: 'Reject' })}
                    variant="outline"
                    onPress={handleReject}
                    size="lg"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    label={t('cleanerDashboard.accept', { defaultValue: 'Accept' })}
                    onPress={handleAccept}
                    size="lg"
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}