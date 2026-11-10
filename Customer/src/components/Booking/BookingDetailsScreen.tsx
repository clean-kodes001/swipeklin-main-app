// Customer/src/components/Booking/BookingDetailsScreen.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Animated,
  Easing,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { LinearGradient } from 'expo-linear-gradient';

import { Text, Button, Screen, AppBar, Card, Pill, Avatar } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import {
  formatDateTime,
  formatCurrency,
  safeCurrencyCode,
} from '../../lib/format';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import { getCleanStatusMeta } from '../../domain/constants/statuses';
import { deleteBooking } from '../../state/actions/bookings/deleteBooking';
import { cancelOccurrence } from '../../state/actions/bookings/cancelOccurrence';
import { BOOKINGS } from '../../lib/api/endpoints';
import { Client } from '../../lib/api/client';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'BookingDetails'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/* ────────────────────────────────────────────────
 *  SHIMMER — hand-rolled, expo-linear-gradient
 *  Theme-aware (light + dark).
 * ──────────────────────────────────────────────── */

function ShimmerBlock({
  width,
  height,
  radius = 8,
  style,
}: {
  width?: number | `${number}%`;
  height: number;
  radius?: number;
  style?: any;
}) {
  const { theme } = useTheme();
  const { colors, isDark } = theme as any;

  const translateX = useRef(new Animated.Value(-1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: 1,
        duration: 1300,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [translateX]);

  const base = colors.surfaceMuted;
  const highlight = isDark
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(255,255,255,0.65)';

  const trackWidth =
    typeof width === 'number' ? width : SCREEN_WIDTH - 2 * 16;

  return (
    <View
      style={[
        {
          width: width ?? '100%',
          height,
          borderRadius: radius,
          backgroundColor: base,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          ...StyleSheet.absoluteFillObject,
          transform: [
            {
              translateX: translateX.interpolate({
                inputRange: [-1, 1],
                outputRange: [-trackWidth, trackWidth],
              }),
            },
          ],
        }}
      >
        <LinearGradient
          colors={['transparent', highlight, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ width: trackWidth / 2, height: '100%' }}
        />
      </Animated.View>
    </View>
  );
}

/* ───────── Room / extra field definitions ───────── */

const ROOM_FIELDS: {
  key: keyof BookingRooms;
  singular: string;
  plural: string;
}[] = [
  { key: 'bedrooms', singular: 'Bedroom', plural: 'Bedrooms' },
  { key: 'washrooms', singular: 'Washroom', plural: 'Washrooms' },
  { key: 'kitchens', singular: 'Kitchen', plural: 'Kitchens' },
  { key: 'livingRooms', singular: 'Living room', plural: 'Living rooms' },
  { key: 'diningRooms', singular: 'Dining room', plural: 'Dining rooms' },
  { key: 'laundryRooms', singular: 'Laundry room', plural: 'Laundry rooms' },
  { key: 'officeRooms', singular: 'Office / Den', plural: 'Offices / Dens' },
  { key: 'otherRooms', singular: 'Other room', plural: 'Other rooms' },
];

const EXTRA_FIELDS: {
  key: keyof BookingExtras;
  singular: string;
  plural: string;
}[] = [
  { key: 'refridgerator', singular: 'Refrigerator', plural: 'Refrigerators' },
  { key: 'stove', singular: 'Stove', plural: 'Stoves' },
  { key: 'dish_washer', singular: 'Dishwasher', plural: 'Dishwashers' },
  { key: 'microwave', singular: 'Microwave', plural: 'Microwaves' },
];

type BookingRooms = {
  bedrooms?: number;
  washrooms?: number;
  kitchens?: number;
  livingRooms?: number;
  diningRooms?: number;
  laundryRooms?: number;
  officeRooms?: number;
  otherRooms?: number;
};

type BookingExtras = {
  refridgerator?: number;
  stove?: number;
  dish_washer?: number;
  microwave?: number;
};

/* ───────── Status string → numeric ───────── */

const STATUS_STRING_TO_NUM: Record<string, number> = {
  pending: 0,
  active: 1,
  confirmed: 1,
  inactive: 2,
  arrived: 3,
  started: 4,
  cancelled: 5,
  ended: 7,
  no_cleaner_found: 8,
  declined: 9,
  amended: 11,
};

const statusToNum = (s: any): number => {
  if (typeof s === 'number') return s;
  const key = String(s ?? '').toLowerCase();
  return STATUS_STRING_TO_NUM[key] ?? 0;
};

/* ───────── Frequency ─────────
 * Same shape as RECURRING_INTERVALS in the booking form:
 *   key / label / hint.
 *
 * Two representations are in play:
 *   - The form uses string keys (`weekly`, `biweekly`, …).
 *   - The API stores the same selection as days (7, 14, …; 0 = one-time).
 *
 * Both directions live here so the display layer never needs to know
 * which one it has.
 */
type RecurringInterval =
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'quarterly'
  | 'semiannual'
  | 'annual';

const RECURRING_INTERVALS: {
  key: RecurringInterval;
  label: string;
  hint: string;
  days: number;
}[] = [
  { key: 'daily', label: 'Daily', hint: 'Every day', days: 1 },
  { key: 'weekly', label: 'Weekly', hint: 'Every week', days: 7 },
  { key: 'biweekly', label: 'Bi-weekly', hint: 'Every 2 weeks', days: 14 },
  { key: 'monthly', label: 'Monthly', hint: 'Every month', days: 30 },
  { key: 'quarterly', label: 'Quarterly', hint: 'Every 3 months', days: 84 },
  { key: 'semiannual', label: 'Semi-annual', hint: 'Every 6 months', days: 182 },
  { key: 'annual', label: 'Annual', hint: 'Every year', days: 365 },
];

const FREQUENCY_BY_KEY = Object.fromEntries(
  RECURRING_INTERVALS.map((f) => [f.key, f]),
) as Record<RecurringInterval, (typeof RECURRING_INTERVALS)[number]>;

const FREQUENCY_BY_DAYS = Object.fromEntries(
  RECURRING_INTERVALS.map((f) => [f.days, f]),
) as Record<number, (typeof RECURRING_INTERVALS)[number]>;

const frequencyLabel = (
  input: number | string | null | undefined,
): string => {
  if (input == null || input === '') return 'One-time';

  if (typeof input === 'string') {
    const key = input.toLowerCase() as RecurringInterval;
    const byKey = FREQUENCY_BY_KEY[key];
    if (byKey) return byKey.label;

    const asNum = Number(input);
    if (!Number.isNaN(asNum) && asNum > 0) {
      const byDays = FREQUENCY_BY_DAYS[asNum];
      if (byDays) return byDays.label;
      return `Every ${asNum} days`;
    }
    return 'One-time';
  }

  if (input === 0) return 'One-time';
  const byDays = FREQUENCY_BY_DAYS[input];
  if (byDays) return byDays.label;
  return `Every ${input} days`;
};

const frequencyHint = (input: number | string | null | undefined): string | null => {
  if (input == null || input === '') return null;

  if (typeof input === 'string') {
    const key = input.toLowerCase() as RecurringInterval;
    const byKey = FREQUENCY_BY_KEY[key];
    if (byKey) return byKey.hint;

    const asNum = Number(input);
    if (!Number.isNaN(asNum) && asNum > 0) {
      const byDays = FREQUENCY_BY_DAYS[asNum];
      if (byDays) return byDays.hint;
    }
    return null;
  }

  if (input === 0) return null;
  const byDays = FREQUENCY_BY_DAYS[input];
  return byDays?.hint ?? null;
};

/* ───────── Name helper ───────── */

const fullName = (u: any): string => {
  if (!u) return '';
  const first = u.firstName ?? u.first_name ?? '';
  const last = u.lastName ?? u.last_name ?? '';
  return `${first} ${last}`.trim() || u.name || '';
};

/* ───────── API response → screen shape ───────── */

const mapBooking = (raw: any) => {
  const subtotal = Number(raw?.amount ?? 0);
  const taxRate = Number(raw?.state?.tax ?? 0);
  const total = subtotal + (subtotal * taxRate) / 100;

  const rawFrequency = raw?.frequency;

  return {
    id: raw?.id,
    status: statusToNum(raw?.status),

    cleanType: raw?.clean_type ?? { name: 'Cleaning' },
    address: raw?.location ?? '—',
    notes: raw?.notes ?? null,

    type: Number(raw?.type ?? 0),
    frequency:
      rawFrequency === null || rawFrequency === undefined ? 0 : rawFrequency,
    scheduledFor:
      raw?.next_schedule_date?.next ??
      raw?.schedule_date ??
      raw?.created_at ??
      null,

    rooms: {
      bedrooms: Number(raw?.bedrooms ?? 0),
      washrooms: Number(raw?.washrooms ?? 0),
      kitchens: Number(raw?.kitchens ?? 0),
      livingRooms: Number(raw?.livingrooms ?? 0),
      diningRooms: Number(raw?.dinningrooms ?? 0),
      laundryRooms: Number(raw?.laundryrooms ?? 0),
      officeRooms: Number(raw?.officerooms ?? 0),
      otherRooms: Number(raw?.otherrooms ?? 0),
    },

    extras: {
      refridgerator: Number(raw?.extras?.refridgerator ?? 0),
      stove: Number(raw?.extras?.stove ?? 0),
      dish_washer: Number(raw?.extras?.dish_washer ?? 0),
      microwave: Number(raw?.extras?.microwave ?? 0),
    },

    subtotal,
    taxRate,
    totalAmount: total,
    currency: safeCurrencyCode(raw?.country?.currency_pay, 'CAD'),

    cleaner: raw?.cleaner ?? null,
  };
};

/* ───────── Loading skeleton ───────── */

function BookingDetailsSkeleton() {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar title={' '} onBack={() => undefined} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
        scrollEnabled={false}
      >
        <Card style={{ padding: spacing.md }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: spacing.sm,
            }}
          >
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <ShimmerBlock width="60%" height={18} radius={6} />
              <ShimmerBlock
                width="40%"
                height={12}
                radius={6}
                style={{ marginTop: 6 }}
              />
            </View>
            <ShimmerBlock width={60} height={22} radius={11} />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: spacing.sm,
              borderRadius: radius.md ?? 10,
              backgroundColor: colors.surfaceMuted,
              gap: spacing.sm,
            }}
          >
            <ShimmerBlock width={18} height={18} radius={9} />
            <View style={{ flex: 1, gap: 5 }}>
              <ShimmerBlock width="35%" height={10} radius={4} />
              <ShimmerBlock width="70%" height={14} radius={4} />
            </View>
          </View>
        </Card>

        <Card style={{ padding: spacing.md }}>
          <ShimmerBlock width="30%" height={12} radius={4} />
          <View style={{ height: spacing.sm }} />
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ marginBottom: spacing.sm, gap: 5 }}>
              <ShimmerBlock width="25%" height={10} radius={4} />
              <ShimmerBlock width="80%" height={14} radius={4} />
            </View>
          ))}
          <View style={{ gap: 6 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <ShimmerBlock key={i} width="100%" height={34} radius={8} />
            ))}
          </View>
        </Card>

        <Card style={{ padding: spacing.md }}>
          <ShimmerBlock width="25%" height={12} radius={4} />
          <View style={{ height: spacing.sm }} />
          <View style={{ gap: 6 }}>
            {[0, 1, 2, 3].map((i) => (
              <ShimmerBlock key={i} width="100%" height={36} radius={8} />
            ))}
          </View>
        </Card>

        <Card style={{ padding: spacing.md }}>
          <ShimmerBlock width="25%" height={12} radius={4} />
          <View style={{ height: spacing.sm }} />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <ShimmerBlock width="35%" height={14} radius={4} />
            <ShimmerBlock width="30%" height={22} radius={6} />
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}

/* ─────────────────────────────────────────────── */

export default function BookingDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const routeItem: any =
    (route.params as any)?.booking ?? (route.params as any)?.item ?? null;
  const bookingId: string | null = routeItem?.id ?? null;

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadBooking = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (!bookingId) {
        setLoading(false);
        return;
      }
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      setError(null);

      try {
        const res = await Client<{ booking: any }>({
          method: 'GET',
          path: `${BOOKINGS}/${bookingId}`,
          processError: false,
        });
        const raw = res.data?.booking ?? null;
        if (mountedRef.current) {
          setBooking(raw ? mapBooking(raw) : null);
        }
      } catch (err: any) {
        if (mountedRef.current) {
          setError(err?.message ?? 'Could not load booking.');
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [bookingId],
  );

  useEffect(() => {
    loadBooking('initial');
  }, [loadBooking]);

  const onRefresh = useCallback(() => {
    loadBooking('refresh');
  }, [loadBooking]);

  /* ───── Actions ───── */

  const doDeleteSeries = () => {
    if (!booking?.id) return;
    dispatch(
      deleteBooking({
        data: { delete: true },
        id: booking.id,
        navigation,
      }),
    );
  };

  const handleCancel = () => {
    Alert.alert(
      t('booking.cancel_dialog_title', { defaultValue: 'Delete this clean?' }),
      '',
      [
        {
          text: t('booking.keep_it', { defaultValue: 'Keep it' }),
          style: 'cancel',
        },
        {
          text: t('booking.cancel_entire_series', {
            defaultValue: 'Delete booking',
          }),
          style: 'destructive',
          onPress: doDeleteSeries,
        },
      ],
    );
  };

  /* ───── No id → error screen ───── */

  if (!bookingId) {
    return (
      <Screen padded>
        <AppBar
          title={t('booking.details', { defaultValue: 'Booking details' })}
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
            {t('booking.not_found_title', { defaultValue: 'Booking not available' })}
          </Text>
          <Text
            style={{
              fontSize: 15,
              lineHeight: 22,
              color: colors.textSecondary,
              marginTop: spacing.sm,
              textAlign: 'center',
            }}
          >
            {t('booking.not_found_body', {
              defaultValue: 'Open this booking again from your bookings list.',
            })}
          </Text>
          <Button
            label={t('common.go_back', { defaultValue: 'Go back' })}
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ marginTop: spacing.lg, minWidth: 200 }}
          />
        </View>
      </Screen>
    );
  }

  /* ───── First paint → shimmer ───── */

  if (loading && !booking) {
    return <BookingDetailsSkeleton />;
  }

  /* ───── Load failed ───── */

  if (!booking) {
    return (
      <Screen padded>
        <AppBar
          title={t('booking.details', { defaultValue: 'Booking details' })}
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
            {t('booking.not_found_title', { defaultValue: 'Booking not available' })}
          </Text>
          <Text
            style={{
              fontSize: 15,
              lineHeight: 22,
              color: colors.textSecondary,
              marginTop: spacing.sm,
              textAlign: 'center',
            }}
          >
            {error ?? 'Please try again.'}
          </Text>
          <Button
            label={t('common.retry', { defaultValue: 'Retry' })}
            onPress={() => loadBooking('initial')}
            size="lg"
            style={{ marginTop: spacing.lg, minWidth: 200 }}
          />
        </View>
      </Screen>
    );
  }

  /* ───── Ready ───── */

  const rawStatus = booking.status;
  const statusMeta = getCleanStatusMeta(rawStatus);
  const pillLabel = t(statusMeta.labelKey, {
    defaultValue: statusMeta.labelDefault,
  });

  const canEdit = rawStatus === 0 || rawStatus === 1;
  const canCancel = rawStatus === 0 || rawStatus === 1 || rawStatus === 3;

  const currency = booking.currency;
  const totalAmount = booking.totalAmount;

  const rooms: BookingRooms = booking.rooms ?? {};
  const roomRows = ROOM_FIELDS.map((r) => ({
    ...r,
    value: Number(rooms?.[r.key] ?? 0),
  }));

  const extras: BookingExtras = booking.extras ?? {};
  const extraRows = EXTRA_FIELDS.map((e) => ({
    ...e,
    value: Number(extras?.[e.key] ?? 0),
  }));

  const cleaner = booking.cleaner;
  const cleanerName = fullName(cleaner);
  const cleanerAvatar = cleaner?.avatar ?? null;
  const cleanerRating = Number(cleaner?.rating ?? 0);

  const scheduleRaw = booking.scheduledFor;
  const isRecurring = booking.type === 1;
  const freqLabel = frequencyLabel(booking.frequency);
  const freqHint = frequencyHint(booking.frequency);

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('booking.details', { defaultValue: 'Booking details' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.md,
          paddingBottom: spacing.huge * 1.2,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {/* ═══════════ HEADER ═══════════ */}
        <Card style={{ padding: spacing.md }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: spacing.sm,
            }}
          >
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text
                numberOfLines={2}
                style={{
                  fontSize: 18,
                  lineHeight: 24,
                  color: colors.textPrimary,
                  fontWeight: '600',
                }}
              >
                {booking.cleanType?.name ?? 'Cleaning'}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  lineHeight: 18,
                  color: colors.textSecondary,
                  marginTop: 4,
                }}
              >
                {t('booking.reference', { defaultValue: 'Booking' })} #{' '}
                {String(booking.id ?? '').slice(0, 8).toUpperCase()}
              </Text>
            </View>
            <Pill label={pillLabel} tone={statusMeta.tone} />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: spacing.sm,
              borderRadius: radius.md ?? 10,
              backgroundColor: colors.surfaceMuted ?? '#F3F4F6',
            }}
          >
            <Feather name="calendar" size={16} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <Text
                style={{
                  fontSize: 11,
                  lineHeight: 15,
                  color: colors.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                {isRecurring
                  ? t('booking.fields.next_cleaning', {
                      defaultValue: 'Next cleaning',
                    })
                  : t('booking.fields.scheduled_for', {
                      defaultValue: 'Scheduled for',
                    })}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 21,
                  color: colors.textPrimary,
                  marginTop: 2,
                }}
                numberOfLines={2}
              >
                {formatDateTime(scheduleRaw)}
              </Text>
            </View>
          </View>
        </Card>

        {/* ═══════════ DETAILS ═══════════ */}
        <Card style={{ padding: spacing.md }}>
          <SectionHeader
            icon="info"
            title={t('booking.sections.details', { defaultValue: 'Details' })}
          />

          <DetailRow
            icon="map-pin"
            label={t('booking.fields.address', { defaultValue: 'Address' })}
            value={booking.address ?? '—'}
          />
          <DetailRow
            icon="home"
            label={t('booking.fields.cleaning_type', {
              defaultValue: 'Type of cleaning',
            })}
            value={booking.cleanType?.name ?? '—'}
          />
          <DetailRow
            icon="repeat"
            label={t('booking.fields.frequency', { defaultValue: 'Frequency' })}
            value={
              isRecurring
                ? freqLabel
                : t('booking.fields.one_time', { defaultValue: 'One-time' })
            }
            hint={isRecurring ? freqHint : null}
          />

          {/* Rooms — ALWAYS shown, zeros included */}
          <View
            style={{
              paddingVertical: spacing.sm,
              borderBottomWidth: booking.notes ? 1 : 0,
              borderBottomColor: colors.divider,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: spacing.xs,
              }}
            >
              <Feather name="grid" size={16} color={colors.textMuted} />
              <Text
                style={{
                  fontSize: 13,
                  lineHeight: 18,
                  color: colors.textSecondary,
                  marginLeft: spacing.sm,
                  fontWeight: '500',
                }}
              >
                {t('booking.fields.rooms', { defaultValue: 'Rooms included' })}
              </Text>
            </View>

            <View style={{ gap: 6 }}>
              {roomRows.map((r) => {
                const isZero = r.value === 0;
                return (
                  <View
                    key={r.key}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 6,
                      paddingHorizontal: spacing.sm,
                      borderRadius: 8,
                      backgroundColor: isZero
                        ? colors.surfaceMuted ?? '#F3F4F6'
                        : `${colors.primary}12`,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        lineHeight: 20,
                        color: isZero ? colors.textMuted : colors.textPrimary,
                      }}
                    >
                      {r.value === 1 ? r.singular : r.plural}
                    </Text>
                    <Text
                      style={{
                        fontSize: 15,
                        lineHeight: 20,
                        fontWeight: '600',
                        color: isZero ? colors.textMuted : colors.primary,
                      }}
                    >
                      {r.value}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {booking.notes ? (
            <DetailRow
              icon="file-text"
              label={t('booking.fields.notes', { defaultValue: 'Notes' })}
              value={booking.notes}
              isLast
            />
          ) : null}
        </Card>

        {/* ═══════════ EXTRAS ═══════════ */}
        <Card style={{ padding: spacing.md }}>
          <SectionHeader
            icon="plus-square"
            title={t('booking.sections.extras', { defaultValue: 'Extras' })}
          />
          <View style={{ gap: 6 }}>
            {extraRows.map((e) => {
              const isZero = e.value === 0;
              return (
                <View
                  key={e.key}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 6,
                    paddingHorizontal: spacing.sm,
                    borderRadius: 8,
                    backgroundColor: isZero
                      ? colors.surfaceMuted ?? '#F3F4F6'
                      : `${colors.primary}10`,
                    opacity: isZero ? 0.6 : 1,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      flex: 1,
                    }}
                  >
                    <Feather
                      name={isZero ? 'minus-circle' : 'check-circle'}
                      size={16}
                      color={isZero ? colors.textMuted : colors.primary}
                    />
                    <Text
                      style={{
                        fontSize: 14,
                        lineHeight: 20,
                        color: isZero ? colors.textMuted : colors.textPrimary,
                        flex: 1,
                      }}
                    >
                      {e.value === 1 ? e.singular : e.plural}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 15,
                      lineHeight: 20,
                      fontWeight: '600',
                      color: isZero ? colors.textMuted : colors.primary,
                    }}
                  >
                    {e.value}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* ═══════════ CLEANER ═══════════ */}
        {cleanerName ? (
          <Card style={{ padding: spacing.md }}>
            <SectionHeader
              icon="user"
              title={t('booking.fields.cleaner', { defaultValue: 'Cleaner' })}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar name={cleanerName} uri={cleanerAvatar} />
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text
                  style={{
                    fontSize: 16,
                    lineHeight: 22,
                    color: colors.textPrimary,
                    textTransform: 'capitalize',
                    fontWeight: '600',
                  }}
                >
                  {cleanerName}
                </Text>
                {cleanerRating > 0 && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginTop: 4,
                    }}
                  >
                    <Ionicons name="star" size={14} color="#FFB800" />
                    <Text
                      style={{
                        fontSize: 13,
                        lineHeight: 18,
                        color: colors.textSecondary,
                        marginLeft: 4,
                      }}
                    >
                      {cleanerRating.toFixed(1)}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                navigation.navigate('ChatRoom', { bookingId: String(booking.id) })
              }
              style={{
                height: 44,
                marginTop: spacing.sm,
                borderRadius: radius.md ?? 10,
                borderWidth: 1.5,
                borderColor: colors.primary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Feather name="message-circle" size={16} color={colors.primary} />
              <Text
                style={{
                  fontSize: 14,
                  lineHeight: 20,
                  color: colors.primary,
                  fontWeight: '600',
                }}
              >
                {t('booking.actions.chat', { defaultValue: 'Chat with cleaner' })}
              </Text>
            </TouchableOpacity>
          </Card>
        ) : null}

        {/* ═══════════ PAYMENT ═══════════ */}
        <Card style={{ padding: spacing.md }}>
          <SectionHeader
            icon="credit-card"
            title={t('booking.sections.payment', { defaultValue: 'Payment' })}
          />

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: spacing.xs,
            }}
          >
            <Text
              style={{
                fontSize: 14,
                lineHeight: 20,
                color: colors.textSecondary,
              }}
            >
              {t('booking.fields.total', { defaultValue: 'Total (tax incl.)' })}
            </Text>
            <Text
              style={{
                fontSize: 20,
                lineHeight: 26,
                color: colors.primary,
                letterSpacing: -0.3,
                fontWeight: '600',
              }}
            >
              {formatCurrency(totalAmount, currency)}
            </Text>
          </View>
        </Card>

        {/* ═══════════ ACTIONS ═══════════ */}
        <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
          {canEdit && (
            <Button
              label={t('booking.actions.edit', { defaultValue: 'Edit booking' })}
              onPress={() =>
                navigation.navigate('EditBooking' as any, {
                  booking: booking,
                  bookingId: booking.id,
                })
              }
              size="lg"
            />
          )}
          {canCancel && (
            <Button
              label={t('booking.actions.cancel', { defaultValue: 'Delete booking' })}
              variant="outline"
              onPress={handleCancel}
              size="lg"
            />
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

/* ───────── Small components ───────── */

const SectionHeader: React.FC<{
  icon: any;
  title: string;
  right?: React.ReactNode;
}> = ({ icon, title, right }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.sm,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 8,
            backgroundColor: `${colors.primary}14`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name={icon} size={14} color={colors.primary} />
        </View>
        <Text
          style={{
            fontSize: 11,
            lineHeight: 15,
            color: colors.textMuted,
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            fontWeight: '600',
          }}
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
};

const DetailRow: React.FC<{
  icon: any;
  label: string;
  value: string;
  hint?: string | null;
  isLast?: boolean;
}> = ({ icon, label, value, hint, isLast }) => {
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
        <Text
          style={{
            fontSize: 11,
            lineHeight: 15,
            color: colors.textMuted,
            marginBottom: 2,
            textTransform: 'uppercase',
            letterSpacing: 0.4,
          }}
        >
          {label}
        </Text>
        <Text
          style={{
            fontSize: 15,
            lineHeight: 21,
            color: colors.textPrimary,
          }}
        >
          {value}
        </Text>
        {hint ? (
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              color: colors.textMuted,
              marginTop: 2,
            }}
          >
            {hint}
          </Text>
        ) : null}
      </View>
    </View>
  );
};