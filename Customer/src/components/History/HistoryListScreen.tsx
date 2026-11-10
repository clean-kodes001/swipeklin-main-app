// Customer/src/components/History/HistoryListScreen.tsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import { getHistory } from '../../state/actions/history/getHistory';
import { handleViewMore } from '../../lib/pagination';
import { safeCurrencyCode } from '../../lib/format';
import { getHistoryBucket } from '../../domain/constants/statuses';

import HistoryCard from './HistoryCard';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Filter = 'all' | 'completed' | 'cancelled';

const FILTERS: Filter[] = ['all', 'completed', 'cancelled'];

const normalize = (item: any, cleanerFallback: string) => ({
  id: String(item?.id ?? ''),
  status: getHistoryBucket(item?.status),
  rawStatus: Number(item?.status ?? 0),
  cleanType: {
    id: Number(item?.clean_type?.id ?? 0),
    name: item?.clean_type?.name ?? 'Cleaning',
  },
  rooms: {},
  extras: {},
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
  rating:
    Number(item?.clean_cleaners?.[0]?.review?.rating ?? 0) || undefined,
  createdAt: item?.created_at ?? '',
  raw: item,
});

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
  borderRadius = 6,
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
          useNativeDriver: false,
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

/** Skeleton mirroring HistoryCard's layout. */
const HistoryCardSkeleton: React.FC<{
  baseColor: string;
  highlightColor: string;
  borderColor: string;
}> = ({ baseColor, highlightColor, borderColor }) => (
  <View style={[styles.skeletonCard, { borderColor }]}>
    {/* Top row: status pill + date */}
    <View style={styles.skeletonTopRow}>
      <ShimmerBlock
        width={72}
        height={20}
        borderRadius={10}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
      <ShimmerBlock
        width={70}
        height={12}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>

    {/* Cleaner row: avatar + name + amount */}
    <View style={styles.skeletonCleanerRow}>
      <ShimmerBlock
        width={44}
        height={44}
        borderRadius={22}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
      <View style={{ flex: 1, marginLeft: 12, gap: 8 }}>
        <ShimmerBlock
          width="60%"
          height={14}
          borderRadius={5}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
        <ShimmerBlock
          width="40%"
          height={11}
          borderRadius={4}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
      </View>
      <ShimmerBlock
        width={68}
        height={16}
        borderRadius={6}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>

    {/* Address row */}
    <ShimmerBlock
      width="78%"
      height={12}
      style={{ marginTop: 12 }}
      baseColor={baseColor}
      highlightColor={highlightColor}
    />

    {/* Footer: type + chevron */}
    <View style={styles.skeletonFooter}>
      <ShimmerBlock
        width={90}
        height={14}
        borderRadius={6}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
      <ShimmerBlock
        width={18}
        height={18}
        borderRadius={9}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>
  </View>
);

const HistorySkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const baseColor = `${colors.textMuted}14`;
  const highlightColor = `${colors.textMuted}2E`;
  const borderColor = colors.divider;

  return (
    <View
      style={{
        paddingHorizontal: spacing.lg,
        gap: spacing.md,
        paddingBottom: spacing.huge,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <HistoryCardSkeleton
          key={i}
          baseColor={baseColor}
          highlightColor={highlightColor}
          borderColor={borderColor}
        />
      ))}
    </View>
  );
};

/* ───────────────────────────── Screen ───────────────────────────── */

export default function HistoryListScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const { history, allPending, pending } = useSelector(
    (s: RootState) => s.history,
  );

  const [filter, setFilter] = useState<Filter>('all');

  useFocusEffect(
    useCallback(() => {
      dispatch(getHistory());
    }, [dispatch]),
  );

  const cleanerFallback = t('history.cleaner_fallback', {
    defaultValue: 'Cleaner',
  });

  const normalized = useMemo(() => {
    const raw = (history as any)?.data ?? [];
    return Array.isArray(raw)
      ? raw.map((item: any) => normalize(item, cleanerFallback))
      : [];
  }, [history, cleanerFallback]);

  const filtered = useMemo(() => {
    if (filter === 'all') return normalized;
    if (filter === 'completed')
      return normalized.filter(h => h.status === 'completed');
    return normalized.filter(h => h.status === 'cancelled');
  }, [normalized, filter]);

  const counts = useMemo(
    () => ({
      all: normalized.length,
      completed: normalized.filter(h => h.status === 'completed').length,
      cancelled: normalized.filter(h => h.status === 'cancelled').length,
    }),
    [normalized],
  );

  // ── First-load shimmer skeleton ──
  if (allPending && normalized.length === 0) {
    return (
      <Screen padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <AppBar
            title={t('history.title', { defaultValue: 'History' })}
            onBack={() => navigation.goBack()}
          />
        </View>
        <HistorySkeleton count={5} />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('history.title', { defaultValue: 'History' })}
          onBack={() => navigation.goBack()}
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
              label={`${t(`history.tabs.${f}`, {
                defaultValue:
                  f === 'all'
                    ? 'All'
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
            {t('history.list_count', {
              count: filtered.length,
              defaultValue:
                filtered.length === 1
                  ? '{{count}} entry'
                  : '{{count}} entries',
            })}
          </Text>
        )}
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="clock"
          title={
            filter === 'all'
              ? t('history.empty', { defaultValue: 'No history yet' })
              : t('history.empty_filtered', {
                  defaultValue: 'No history in this filter',
                })
          }
          description={
            filter === 'all'
              ? t('history.empty_body', {
                  defaultValue:
                    'Your completed and cancelled cleanings will appear here.',
                })
              : t('history.empty_filtered_body', {
                  defaultValue:
                    'Try a different filter to see more history.',
                })
          }
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={h => h.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          onRefresh={() => dispatch(getHistory())}
          refreshing={allPending}
          renderItem={({ item, index }) => (
            <HistoryCard
              item={item}
              index={index}
              onPress={() =>
                navigation.navigate('HistoryDetails', {
                  booking: item,
                })
              }
            />
          )}
          ListFooterComponent={
            (history as any)?.next_page_url ? (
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
                      pageUrl: (history as any).next_page_url,
                      distructurer: 'histories',
                      setNextPage: () => {},
                      setPrevPage: () => {},
                      setPage: () => {},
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
  skeletonCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'transparent',
  },
  skeletonTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  skeletonCleanerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skeletonFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
});