// Customer/src/components/Booking/BookingListScreen.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, FlatList, Animated, Easing, StyleSheet } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { Text, Screen, AppBar, Chip, EmptyState, Button } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { getBookings } from '../../state/actions/bookings/getBookings';
import { safeCurrencyCode } from '../../lib/format';

import BookingCard from './BookingCard';
import { handleViewMore } from '../../lib/pagination';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Filter = 'upcoming' | 'completed' | 'cancelled';

const FILTERS: Filter[] = ['upcoming', 'completed', 'cancelled'];

function normalizeStatus(status: any): string {
  const numeric = Number(status);
  if (Number.isFinite(numeric)) {
    if (numeric === 1) return 'confirmed';
    if (numeric === 7 || numeric === 10) return 'completed';
    if ([5, 6, 9, 12].includes(numeric)) return 'cancelled';
    if (numeric === 3) return 'arrived';
    if (numeric === 4) return 'in_progress';
    return 'pending';
  }
  return String(status ?? 'pending');
}

const normalizeBooking = (item: any, cleanerFallback: string): any => ({
  id: String(item?.id ?? ''),
  status: normalizeStatus(item?.status),
  cleanType: {
    id: Number(item?.clean_type?.id ?? 0),
    name: item?.clean_type?.name ?? 'Cleaning',
  },
  rooms: {
    bedrooms: Number(item?.bedrooms ?? 0),
    washrooms: Number(item?.washrooms ?? 0),
    kitchens: Number(item?.kitchens ?? 0),
    otherRooms: Number(item?.otherrooms ?? 0),
    livingRooms: Number(item?.livingrooms ?? 0),
    diningRooms: Number(item?.dinningrooms ?? 0),
    laundryRooms: Number(item?.laundryrooms ?? 0),
    officeRooms: Number(item?.officerooms ?? 0),
  },
  extras: item?.extras ?? {},
  address: item?.location ?? '',
  scheduledFor: item?.schedule_date ?? item?.created_at,
  totalAmount: Number(item?.amount ?? 0),
  currency: safeCurrencyCode(item?.country?.currency, 'CAD'),
  cleaner: item?.clean_cleaners?.[0]?.user
    ? {
        id: String(item.clean_cleaners[0].user.id),
        firstName: item.clean_cleaners[0].user.first_name ?? cleanerFallback,
        lastName: item.clean_cleaners[0].user.last_name ?? '',
        avatar: item.clean_cleaners[0].user.avatar ?? null,
        rating: Number(item.clean_cleaners[0].user.rating ?? 5),
        completedJobs: 0,
      }
    : null,
  notes: item?.notes ?? '',
  createdAt: item?.created_at ?? '',
});

const UPCOMING_STATUSES = [
  'pending',
  'confirmed',
  'accepted',
  'arrived',
  'in_progress',
];

/* ───────────────────────── Shimmer primitives ───────────────────────── */

const ShimmerBlock: React.FC<{
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: any;
  baseColor: string;
  highlightColor: string;
}> = ({
  width = '100%',
  height,
  borderRadius = 8,
  style,
  baseColor,
  highlightColor,
}) => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false, // backgroundColor interpolation
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [baseColor, highlightColor],
  });

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor }, style]}
    />
  );
};

/** Skeleton mirroring BookingCard's layout. */
const BookingCardSkeleton: React.FC<{
  baseColor: string;
  highlightColor: string;
}> = ({ baseColor, highlightColor }) => (
  <View style={styles.card}>
    {/* top row: service + status chip */}
    <View style={styles.row}>
      <ShimmerBlock
        width="55%"
        height={16}
        borderRadius={6}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
      <ShimmerBlock
        width={78}
        height={22}
        borderRadius={11}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>

    {/* address */}
    <ShimmerBlock
      width="82%"
      height={12}
      borderRadius={5}
      style={{ marginTop: 14 }}
      baseColor={baseColor}
      highlightColor={highlightColor}
    />

    {/* date */}
    <ShimmerBlock
      width="46%"
      height={12}
      borderRadius={5}
      style={{ marginTop: 8 }}
      baseColor={baseColor}
      highlightColor={highlightColor}
    />

    <View style={styles.divider} />

    {/* bottom row: cleaner + price */}
    <View style={styles.row}>
      <View style={styles.cleanerRow}>
        <ShimmerBlock
          width={32}
          height={32}
          borderRadius={16}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
        <ShimmerBlock
          width={96}
          height={12}
          borderRadius={5}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
      </View>
      <ShimmerBlock
        width={64}
        height={16}
        borderRadius={6}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>
  </View>
);

const BookingSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const baseColor = `${colors.textMuted}14`;
  const highlightColor = `${colors.textMuted}2E`;

  return (
    <View
      style={{
        paddingHorizontal: spacing.lg,
        gap: spacing.md,
        paddingBottom: spacing.huge,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <BookingCardSkeleton
          key={i}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
      ))}
    </View>
  );
};

/* ───────────────────────────── Screen ───────────────────────────── */

export default function BookingListScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const { bookings, allPending, pending } = useSelector(
    (s: RootState) => s.bookings,
  );

  const [filter, setFilter] = useState<Filter>('upcoming');
  const [nextPage, setNextPage] = useState<string | null>(
    (bookings as any)?.next_page_url ?? null,
  );
  const [list, setList] = useState<any[]>([]);

  const cleanerFallback = t('booking.cleaner_fallback', {
    defaultValue: 'Cleaner',
  });

  const refresh = useCallback(() => {
    dispatch(getBookings());
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      dispatch(getBookings());
    }, [dispatch]),
  );

  const normalized = useMemo(() => {
    const raw = (bookings as any)?.data ?? [];
    return raw.map((item: any) => normalizeBooking(item, cleanerFallback));
  }, [bookings, cleanerFallback]);

  const filtered = useMemo(() => {
    if (filter === 'upcoming')
      return normalized.filter(b => UPCOMING_STATUSES.includes(b.status));
    if (filter === 'completed')
      return normalized.filter(b => b.status === 'completed');
    return normalized.filter(b => b.status === 'cancelled');
  }, [normalized, filter]);

  const counts = useMemo(
    () => ({
      upcoming: normalized.filter(b => UPCOMING_STATUSES.includes(b.status))
        .length,
      completed: normalized.filter(b => b.status === 'completed').length,
      cancelled: normalized.filter(b => b.status === 'cancelled').length,
    }),
    [normalized],
  );

  const ListHeader = (
    <View style={{ paddingHorizontal: spacing.lg }}>
      <AppBar
        onBack={() => navigation.goBack()}
        title={t('booking.title', { defaultValue: 'Bookings' })}
      />

      <View
        style={{
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.md,
        }}
      >
        {FILTERS.map(f => (
          <Chip
            key={f}
            label={`${t(`booking.tabs.${f}`, {
              defaultValue:
                f === 'upcoming'
                  ? 'Upcoming'
                  : f === 'completed'
                  ? 'Completed'
                  : 'Cancelled',
            })}${counts[f] ? ` (${counts[f]})` : ''}`}
            selected={filter === f}
            onPress={() => setFilter(f)}
          />
        ))}
      </View>

      {filtered.length > 0 && (
        <Text
          variant="bodySmall"
          color="textSecondary"
          style={{ marginBottom: spacing.md }}
        >
          {t('booking.list_count', {
            count: filtered.length,
            defaultValue:
              filtered.length === 1
                ? '{{count}} booking'
                : '{{count}} bookings',
          })}
        </Text>
      )}
    </View>
  );

  // ── Loading state: shimmer skeleton instead of spinner ──
  if (allPending && normalized.length === 0) {
    return (
      <Screen padded={false}>
        {ListHeader}
        <BookingSkeleton count={5} />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      {filtered.length === 0 ? (
        <>
          {ListHeader}
          <EmptyState
            icon="calendar"
            title={
              filter === 'upcoming'
                ? t('booking.empty', { defaultValue: 'No upcoming bookings' })
                : t('booking.empty_filtered', {
                    defaultValue: 'No bookings in this filter',
                  })
            }
            description={
              filter === 'upcoming'
                ? t('booking.empty_upcoming_body', {
                    defaultValue:
                      'Book your first cleaning to get started.',
                  })
                : t('booking.empty_filtered_body', {
                    defaultValue:
                      'Try a different filter to see more bookings.',
                  })
            }
          />
        </>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={b => b.id}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={{
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          onRefresh={refresh}
          refreshing={allPending}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <BookingCard
                booking={item}
                onPress={() =>
                  navigation.navigate('BookingDetails', { bookingId: item.id })
                }
              />
            </View>
          )}
          ListFooterComponent={
            (bookings as any)?.next_page_url ? (
              <View
                style={{
                  paddingHorizontal: spacing.lg,
                  paddingTop: spacing.md,
                  alignItems: 'center',
                }}
              >
                <Button
                  label={t('common.more', { defaultValue: 'More' })}
                  variant="outline"
                  loading={pending}
                  onPress={() =>
                    handleViewMore({
                      dispatch,
                      pageUrl: (bookings as any).next_page_url,
                      distructurer: 'bookings',
                      setNextPage,
                      setPrevPage: () => {},
                      setPage: setList,
                      setLastViewedList: () => {},
                    })
                  }
                />
              </View>
            ) : null
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: 'transparent',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(127,127,127,0.15)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cleanerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(127,127,127,0.15)',
    marginVertical: 14,
  },
});