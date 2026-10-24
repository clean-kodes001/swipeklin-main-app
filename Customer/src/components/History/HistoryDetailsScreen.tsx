// src/components/History/HistoryDetailsScreen.tsx
import React from 'react';
import { View, ScrollView, Alert } from 'react-native';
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
import { mockHistory } from '../../domain/mocks/mockHistory';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'HistoryDetails'>;

export default function HistoryDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  // ── FIX: look up by bookingId, not index 0 ─────────────────
  const item = mockHistory.find((h) => h.id === route.params.bookingId);

  // ── Fallback ─────────────────────────────────────────────
  if (!item) {
    return (
      <Screen padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <AppBar
            title={t('history.details')}
            onBack={() => navigation.goBack()}
          />
        </View>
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
            History not found
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            align="center"
            style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}
          >
            This entry may have been removed or is no longer available.
          </Text>
          <Button
            label="Go back"
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ minWidth: 160 }}
          />
        </View>
      </Screen>
    );
  }

  const hasRating = typeof (item as any).rating === 'number';
  const rating = (item as any).rating as number | undefined;

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('history.details')}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero: type + date + status ─────────────────── */}
        <Card>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: spacing.sm,
            }}
          >
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text variant="title" numberOfLines={2}>
                {item.cleanType.name}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 3,
                }}
              >
                <Feather
                  name="calendar"
                  size={11}
                  color={colors.textMuted}
                  style={{ marginRight: 4 }}
                />
                <Text variant="caption" color="textMuted">
                  {formatDateTime(item.scheduledFor)}
                </Text>
              </View>
            </View>
            <Pill
              label={
                CLEAN_STATUS_LABEL[
                  item.status as keyof typeof CLEAN_STATUS_LABEL
                ]
              }
              tone={
                CLEAN_STATUS_TONE[
                  item.status as keyof typeof CLEAN_STATUS_TONE
                ]
              }
            />
          </View>
        </Card>

        {/* ── Details ─────────────────────────────────────── */}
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
            label={t('history.fields.address')}
            value={item.address}
          />
          <DetailRow
            icon="home"
            label={t('history.fields.cleaning_type')}
            value={item.cleanType.name}
          />
          <DetailRow
            icon="dollar-sign"
            label={t('history.fields.amount')}
            value={formatCurrency(item.totalAmount, item.currency)}
            isLast={!hasRating}
          />
          {hasRating && rating !== undefined && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingTop: spacing.sm,
                paddingBottom: spacing.sm,
                borderTopWidth: 1,
                borderTopColor: colors.divider,
              }}
            >
              <Feather
                name="star"
                size={16}
                color={colors.textMuted}
                style={{ marginRight: spacing.sm }}
              />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="textMuted">
                  {t('history.fields.rating')}
                </Text>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}
                >
                  <Ionicons name="star" size={14} color="#FFB800" />
                  <Text variant="body" style={{ marginLeft: 4 }}>
                    {rating.toFixed(1)} / 5.0
                  </Text>
                </View>
              </View>
            </View>
          )}
        </Card>

        {/* ── Cleaner ─────────────────────────────────────── */}
        {item.cleaner && (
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
              {t('history.fields.cleaner')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar
                name={`${item.cleaner.firstName} ${item.cleaner.lastName}`}
                uri={item.cleaner.avatar}
              />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text variant="title">
                  {item.cleaner.firstName} {item.cleaner.lastName}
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
                    {item.cleaner.rating.toFixed(1)}
                  </Text>
                  {typeof item.cleaner.completedJobs === 'number' && (
                    <>
                      <Text
                        variant="caption"
                        color="textMuted"
                        style={{ marginHorizontal: 6 }}
                      >
                        ·
                      </Text>
                      <Text variant="caption" color="textMuted">
                        {item.cleaner.completedJobs} jobs
                      </Text>
                    </>
                  )}
                </View>
              </View>
            </View>
          </Card>
        )}

        {/* ── Actions ─────────────────────────────────────── */}
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <Button
            label={t('history.actions.receipt')}
            variant="outline"
            onPress={() => {
              Alert.alert('Receipt', 'Receipt will be available soon.');
              // Or: navigation.navigate('PaymentDetails', { paymentId: item.paymentId })
            }}
            size="lg"
          />
          <Button
            label={t('history.actions.rebook')}
            onPress={() =>
              navigation.navigate('Tabs' as any)
              // Ideally: navigation.navigate('CreateBooking', { prefillFrom: item.id })
            }
            size="lg"
          />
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