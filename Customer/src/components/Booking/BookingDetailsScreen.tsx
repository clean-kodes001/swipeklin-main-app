// src/components/Booking/BookingDetailsScreen.tsx
import React from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, Ionicons } from '@expo/vector-icons';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import {
  Text,
  Button,
  Screen,
  AppBar,
  Card,
  Pill,
  Avatar,
} from '../../ui';
import { formatDateTime, formatCurrency } from '../../lib/format';
import {
  CLEAN_STATUS_LABEL,
  CLEAN_STATUS_TONE,
} from '../../domain/constants/statuses';
import { findMockBooking } from '../../domain/mocks/mockBooking';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'BookingDetails'>;

export default function BookingDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const booking = findMockBooking(route.params.bookingId);

  // ── Fallback ─────────────────────────────────────────────
  if (!booking) {
    return (
      <Screen padded>
        <AppBar
          title={t('booking.details')}
          onBack={() => navigation.goBack()}
        />
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <Feather name="alert-circle" size={48} color={colors.textMuted} />
          <Text variant="title" style={{ marginTop: spacing.md }}>
            {t('errors.generic')}
          </Text>
          <Button
            label="Go back"
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ marginTop: spacing.lg, minWidth: 160 }}
          />
        </View>
      </Screen>
    );
  }

  const canCancel = ['pending', 'confirmed', 'accepted'].includes(booking.status);
  const canEdit = ['pending', 'confirmed', 'accepted'].includes(booking.status);

  const handleCancel = () => {
    Alert.alert(
      t('booking.actions.cancel'),
      'Are you sure you want to cancel this booking?',
      [
        { text: t('common.no'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: () => {
            // TODO: call API
            Alert.alert('Cancelled', 'Your booking has been cancelled.');
            navigation.goBack();
          },
        },
      ],
    );
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('booking.details')}
          onBack={() => navigation.goBack()}
        />
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge * 1.5,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero card: type + status + date ──────────────── */}
        <Card>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: spacing.md,
            }}
          >
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text variant="title" numberOfLines={2}>
                {booking.cleanType.name}
              </Text>
              <Text
                variant="bodySmall"
                color="textSecondary"
                style={{ marginTop: 2 }}
              >
                Booking #{booking.id.slice(0, 8).toUpperCase()}
              </Text>
            </View>
            <Pill
              label={
                CLEAN_STATUS_LABEL[
                  booking.status as keyof typeof CLEAN_STATUS_LABEL
                ]
              }
              tone={
                CLEAN_STATUS_TONE[
                  booking.status as keyof typeof CLEAN_STATUS_TONE
                ]
              }
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: spacing.sm,
              borderRadius: radius.md ?? 8,
              backgroundColor: colors.surfaceMuted ?? '#F3F4F6',
            }}
          >
            <Feather name="calendar" size={16} color={colors.primary} />
            <Text
              variant="bodySmall"
              style={{ marginLeft: spacing.sm, flex: 1 }}
              numberOfLines={1}
            >
              {formatDateTime(booking.scheduledFor)}
            </Text>
          </View>
        </Card>

        {/* ── Details ──────────────────────────────────────── */}
        <Card>
          <Text
            variant="label"
            color="textMuted"
            style={{
              marginBottom: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Details
          </Text>

          <DetailRow
            icon="map-pin"
            label={t('booking.fields.address')}
            value={booking.address}
          />
          <DetailRow
            icon="home"
            label={t('booking.fields.cleaning_type')}
            value={booking.cleanType.name}
          />
          <DetailRow
            icon="grid"
            label={t('booking.fields.rooms')}
            value={`${booking.rooms?.bedrooms ?? 0} bd · ${booking.rooms?.washrooms ?? 0} ba · ${booking.rooms?.kitchens ?? 0} kit`}
          />
          {booking.notes ? (
            <DetailRow
              icon="file-text"
              label={t('booking.fields.notes')}
              value={booking.notes}
              isLast
            />
          ) : null}
        </Card>

        {/* ── Cleaner ──────────────────────────────────────── */}
        {booking.cleaner && (
          <Card>
            <Text
              variant="label"
              color="textMuted"
              style={{
                marginBottom: spacing.md,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {t('booking.fields.cleaner')}
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar
                name={`${booking.cleaner.firstName} ${booking.cleaner.lastName}`}
                uri={booking.cleaner.avatar}
              />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text variant="title">
                  {booking.cleaner.firstName} {booking.cleaner.lastName}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: 3,
                  }}
                >
                  <Ionicons name="star" size={12} color="#FFB800" />
                  <Text
                    variant="caption"
                    color="textSecondary"
                    style={{ marginLeft: 3 }}
                  >
                    {booking.cleaner.rating.toFixed(1)}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ marginHorizontal: 6 }}
                  >
                    ·
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {booking.cleaner.completedJobs} jobs
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                gap: spacing.sm,
                marginTop: spacing.md,
              }}
            > 
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  navigation.navigate('ChatRoom' as any, { bookingId: booking.id })
                }
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: radius.md ?? 8,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Feather
                  name="message-circle"
                  size={16}
                  color={colors.primary}
                />
                <Text variant="bodySmall" color="primary">
                  {t('booking.actions.chat')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  /* Linking.openURL(`tel:${booking.cleaner.phone}`) */
                }}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: radius.md ?? 8,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Feather name="phone" size={16} color={colors.primary} />
                <Text variant="bodySmall" color="primary">
                  Call
                </Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}

        {/* ── Price breakdown ─────────────────────────────── */}
        <Card>
          <Text
            variant="label"
            color="textMuted"
            style={{
              marginBottom: spacing.md,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Payment
          </Text>

          <PriceRow
            label="Subtotal"
            value={formatCurrency(booking.totalAmount, booking.currency)}
          />
          <View
            style={{
              height: 1,
              backgroundColor: colors.divider,
              marginVertical: spacing.sm,
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text variant="title">Total</Text>
            <Text variant="title" color="primary">
              {formatCurrency(booking.totalAmount, booking.currency)}
            </Text>
          </View>
        </Card>

        {/* ── Actions ─────────────────────────────────────── */}
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          {canEdit && (
            <Button
              label={t('booking.edit')}
              onPress={() =>
                navigation.navigate('EditBooking', { bookingId: booking.id })
              }
              size="lg"
            />
          )}
          {canCancel && (
            <Button
              label={t('booking.actions.cancel')}
              variant="outline"
              onPress={handleCancel}
              size="lg"
            />
          )}
          {!canEdit && !canCancel && (
            <Button
              label={t('booking.actions.rebook')}
              onPress={() => {
                /* navigation.navigate('CreateBooking', ...) */
              }}
              size="lg"
            />
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

// ── Sub-components ─────────────────────────────────────────
const DetailRow: React.FC<{
  icon: any;
  label: string;
  value: string;
  isLast?: boolean;
}> = ({ icon, label, value, isLast }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: spacing.sm,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: colors.divider,
      }}
    >
      <Feather
        name={icon}
        size={16}
        color={colors.textMuted}
        style={{ marginTop: 2, marginRight: spacing.sm }}
      />
      <View style={{ flex: 1 }}>
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        <Text variant="body" style={{ marginTop: 2 }}>
          {value}
        </Text>
      </View>
    </View>
  );
};

const PriceRow: React.FC<{
  label: string;
  value: string;
  muted?: boolean;
}> = ({ label, value, muted }) => {
  const { theme } = useTheme();
  const { spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.sm,
      }}
    >
      <Text variant="bodySmall" color="textSecondary">
        {label}
      </Text>
      <Text variant="bodySmall" color={muted ? 'textSecondary' : 'textPrimary'}>
        {value}
      </Text>
    </View>
  );
};