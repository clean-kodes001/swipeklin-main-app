// Cleaner/screens/History/History.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { Screen, Text } from '../../ui';
import { useTheme } from '@theme';
import HistoryItem from '../../components/History/HistoryItem';
import { getHistory } from '../../store/actions/history/getHistory';
import { handleViewMore } from '../../utils/viewMore';

type Filter = 'all' | 'completed' | 'cancelled';

const COMPLETED_STATUSES = [7, 10];
const CANCELLED_STATUSES = [5, 6, 9, 12];

const pickHistoryArray = (history: any, historyData: any): any[] => {
  if (Array.isArray(historyData) && historyData.length > 0) return historyData;
  if (Array.isArray(history?.data)) return history.data;
  return [];
};

// ── Theme palette ─────────────────────────────────────────────────────
const usePalette = () => {
  const { theme } = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    background: c.background ?? (isDark ? '#0E1020' : '#F5F6F8'),
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceMuted: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    primarySoft: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    border: c.border ?? c.divider ?? (isDark ? '#2A2E45' : '#E4E4EA'),
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A94A2'),
    textInverse: c.textInverse ?? '#FFFFFF',
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    // Skeleton — shimmer sits ON the muted block, so highlight must be
    // darker in dark mode, not lighter, or it whites out the card.
    skeletonBase: c.surfaceMuted ?? (isDark ? '#1E2136' : '#EEF1F5'),
    skeletonHighlight:
      c.surface ?? (isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF'),
    // Active chip count badge
    chipBadgeBgActive: isDark
      ? 'rgba(255,255,255,0.18)'
      : 'rgba(255,255,255,0.20)',
    chipBadgeBgInactive: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
  };
};

const History: React.FC = () => {
  const { t } = useTranslation();
  const palette = usePalette();
  const dispatch = useDispatch<any>();

  const { history, historyData, pending, allPending } = useSelector(
    (s: any) => s.history,
  );

  // Seed list from Redux so re-entry is instant.
  const seeded = pickHistoryArray(history, historyData);
  const [list, setList] = useState<any[]>(seeded);
  const [lastViewedList, setLastViewedList] = useState<any[]>(seeded);
  const [nextPage, setNextPage] = useState<string | null>(
    history?.next_page_url ?? null,
  );
  const [prevPage, setPrevPage] = useState<string | null>(
    history?.prev_page_url ?? null,
  );
  const [filter, setFilter] = useState<Filter>('all');
  const [refreshing, setRefreshing] = useState(false);

  // `initialised` must be STATE (not a ref) so it commits in the same batch
  // as setList — otherwise there's a render window where initialised=true
  // but list=[] and the empty state flashes.
  const [initialised, setInitialised] = useState<boolean>(seeded.length > 0);

  // Shimmer animation
  const shimmerProgress = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(shimmerProgress, {
        toValue: 1,
        duration: 1400,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerProgress]);

  const shimmerTranslate = shimmerProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-220, 400],
  });

  // Sync Redux → local state. Set initialised in the SAME commit as list.
  const syncFromRedux = useCallback(() => {
    const hasPayload =
      Array.isArray(historyData) || Array.isArray(history?.data);
    const data = pickHistoryArray(history, historyData);

    setList(data);
    setLastViewedList(data);
    setNextPage(history?.next_page_url ?? null);
    setPrevPage(history?.prev_page_url ?? null);

    if (hasPayload || data.length > 0) {
      setInitialised(true);
    }
  }, [history, historyData]);

  // Kick off the fetch immediately on mount so the skeleton isn't held
  // by useFocusEffect's post-paint scheduling.
  useEffect(() => {
    dispatch(getHistory());
  }, [dispatch]);

  // Refresh whenever the screen regains focus (also syncs Redux → local).
  useFocusEffect(
    useCallback(() => {
      syncFromRedux();
      dispatch(getHistory());
    }, [syncFromRedux, dispatch]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await dispatch(getHistory());
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

  const handleLoadMore = useCallback(() => {
    if (!nextPage || pending) return;
    handleViewMore({
      dispatch,
      pageUrl: nextPage,
      distructurer: 'histories',
      setNextPage,
      setPrevPage,
      setPage: setList,
      setLastViewedList,
    });
  }, [nextPage, pending, dispatch]);

  const filterCounts = useMemo(() => {
    let completed = 0;
    let cancelled = 0;
    for (const item of list) {
      const status = item?.clean?.status;
      if (COMPLETED_STATUSES.includes(status)) completed++;
      else if (CANCELLED_STATUSES.includes(status)) cancelled++;
    }
    return { all: list.length, completed, cancelled };
  }, [list]);

  const visible = useMemo(() => {
    if (filter === 'all') return list;
    if (filter === 'completed') {
      return list.filter((i) => COMPLETED_STATUSES.includes(i?.clean?.status));
    }
    return list.filter((i) => CANCELLED_STATUSES.includes(i?.clean?.status));
  }, [list, filter]);

  const anyPending = !!(allPending || pending);

  // Loading whenever we haven't committed a real payload yet.
  const isLoadingFirstLoad = !initialised;
  // Empty only after a payload was committed AND nothing is in flight.
  const isTrulyEmpty = initialised && !anyPending && list.length === 0;

  // ── Skeleton pieces (no border, no shadow) ──────────────────────
  const ShimmerBlock = ({
    width = '100%',
    height = 12,
    radiusValue = 8,
    style = {},
  }: {
    width?: number | `${number}%`;
    height?: number;
    radiusValue?: number;
    style?: any;
  }) => (
    <View
      style={{
        width,
        height,
        borderRadius: radiusValue,
        backgroundColor: palette.skeletonBase,
        overflow: 'hidden',
        ...style,
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: 180,
          transform: [{ translateX: shimmerTranslate }],
        }}
      >
        <LinearGradient
          colors={[
            'transparent',
            palette.skeletonHighlight,
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </View>
  );

  const SkeletonCard = () => (
    <View
      style={{
        backgroundColor: palette.surface,
        borderRadius: 20,
        padding: 16,
        marginBottom: 14,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 18,
        }}
      >
        <ShimmerBlock width={44} height={44} radiusValue={16} />
        <View style={{ flex: 1, marginLeft: 12, gap: 10 }}>
          <ShimmerBlock width="62%" height={13} />
          <ShimmerBlock width="40%" height={10} />
        </View>
        <ShimmerBlock width={66} height={24} radiusValue={20} />
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <View style={{ flex: 1, gap: 9 }}>
          <ShimmerBlock width="58%" height={9} />
          <ShimmerBlock width="76%" height={12} />
        </View>
        <View style={{ flex: 1, gap: 9 }}>
          <ShimmerBlock width="46%" height={9} />
          <ShimmerBlock width="68%" height={12} />
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <ShimmerBlock width="34%" height={10} />
        <ShimmerBlock width={85} height={12} />
      </View>
    </View>
  );

  const Chip = ({
    value,
    label,
    count,
  }: {
    value: Filter;
    label: string;
    count: number;
  }) => {
    const active = filter === value;
    return (
      <Pressable
        onPress={() => setFilter(value)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 12,
          backgroundColor: active ? palette.primary : palette.surface,
          borderWidth: 1,
          borderColor: active ? palette.primary : palette.border,
        }}
      >
        <Text
          variant="bodySmall"
          weight={active ? 'semibold' : 'medium'}
          style={{
            fontSize: 12.5,
            color: active ? palette.textInverse : palette.textSecondary,
          }}
        >
          {label}
        </Text>
        <View
          style={{
            minWidth: 20,
            height: 20,
            paddingHorizontal: 5,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: active
              ? palette.chipBadgeBgActive
              : palette.chipBadgeBgInactive,
          }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: '500',
              color: active ? palette.textInverse : palette.textMuted,
            }}
          >
            {count}
          </Text>
        </View>
      </Pressable>
    );
  };

  const EmptyHistory = (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingVertical: 60,
      }}
    >
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 28,
          backgroundColor: palette.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 22,
        }}
      >
        <MaterialCommunityIcons
          name="clipboard-text-clock-outline"
          size={38}
          color={palette.primary}
        />
      </View>
      <Text
        variant="h3"
        weight="semibold"
        align="center"
        style={{ fontSize: 19, marginBottom: 8, color: palette.textPrimary }}
      >
        {t('history.no_history', { defaultValue: 'No history yet' })}
      </Text>
      <Text
        variant="body"
        align="center"
        style={{
          lineHeight: 22,
          maxWidth: 270,
          fontSize: 13,
          color: palette.textMuted,
        }}
      >
        {t('history.no_history_body', {
          defaultValue:
            'Completed and cancelled cleans will show up here once you take your first job.',
        })}
      </Text>
      <Pressable
        onPress={handleRefresh}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
          marginTop: 24,
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderRadius: 12,
          backgroundColor: palette.primary,
        }}
      >
        <Feather name="refresh-cw" size={14} color={palette.textInverse} />
        <Text
          variant="bodySmall"
          weight="medium"
          style={{ color: palette.textInverse, fontSize: 13 }}
        >
          {t('history.refresh', { defaultValue: 'Refresh' })}
        </Text>
      </Pressable>
    </View>
  );

  const EmptyFilter = (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 65,
        paddingHorizontal: 32,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 22,
          backgroundColor: palette.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <Feather name="filter" size={25} color={palette.textMuted} />
      </View>
      <Text
        variant="body"
        weight="semibold"
        align="center"
        style={{ marginBottom: 6, fontSize: 15, color: palette.textPrimary }}
      >
        No matching cleans
      </Text>
      <Text
        variant="bodySmall"
        align="center"
        style={{ lineHeight: 21, fontSize: 12, color: palette.textMuted }}
      >
        {t('history.no_filter_match', {
          filter,
          defaultValue: `No ${filter} cleans yet.`,
        })}
      </Text>
      <Pressable
        onPress={() => setFilter('all')}
        style={{
          marginTop: 18,
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 10,
          backgroundColor: palette.primarySoft,
        }}
      >
        <Text
          variant="bodySmall"
          weight="semibold"
          style={{ fontSize: 12, color: palette.primary }}
        >
          {t('history.show_all', { defaultValue: 'Show all' })}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <Screen edges={['top']} padded={false}>
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View>
              <Text
                variant="h2"
                weight="semibold"
                style={{
                  fontSize: 23,
                  letterSpacing: -0.6,
                  color: palette.textPrimary,
                }}
              >
                {t('history.title', { defaultValue: 'History' })}
              </Text>
              <Text
                variant="caption"
                style={{
                  fontSize: 12,
                  marginTop: 5,
                  color: palette.textMuted,
                }}
              >
                {list.length > 0
                  ? `${list.length} ${
                      list.length === 1 ? 'clean' : 'cleans'
                    } in your activity`
                  : 'Your cleaning activity'}
              </Text>
            </View>
            <Pressable
              onPress={handleRefresh}
              disabled={refreshing}
              hitSlop={10}
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                backgroundColor: palette.surface,
                borderWidth: 1,
                borderColor: palette.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={palette.primary} />
              ) : (
                <Feather
                  name="refresh-cw"
                  size={17}
                  color={palette.textSecondary}
                />
              )}
            </Pressable>
          </View>
        </View>

        {!isTrulyEmpty && !isLoadingFirstLoad && (
          <View style={{ paddingHorizontal: 20, paddingBottom: 18 }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
            >
              <Chip value="all" label="All" count={filterCounts.all} />
              <Chip
                value="completed"
                label="Completed"
                count={filterCounts.completed}
              />
              <Chip
                value="cancelled"
                label="Cancelled"
                count={filterCounts.cancelled}
              />
            </View>
          </View>
        )}

        <View style={{ flex: 1 }}>
          {isLoadingFirstLoad ? (
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingBottom: 50,
                paddingTop: 2,
              }}
              showsVerticalScrollIndicator={false}
            >
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </ScrollView>
          ) : isTrulyEmpty ? (
            EmptyHistory
          ) : (
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingBottom: 60,
                flexGrow: 1,
              }}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={palette.primary}
                  colors={[palette.primary]}
                />
              }
            >
              {visible.length === 0 ? (
                EmptyFilter
              ) : (
                <>
                  {visible.map((item: any, index: number) => (
                    <View
                      key={`${item?.id ?? index}`}
                      style={{ marginBottom: 2 }}
                    >
                      <HistoryItem clean={item} />
                    </View>
                  ))}
                  {nextPage && (
                    <View
                      style={{
                        alignItems: 'center',
                        marginTop: 14,
                        marginBottom: 20,
                      }}
                    >
                      <Pressable
                        disabled={pending}
                        onPress={handleLoadMore}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 9,
                          minWidth: 145,
                          paddingHorizontal: 22,
                          paddingVertical: 13,
                          borderRadius: 12,
                          backgroundColor: palette.surface,
                          borderWidth: 1,
                          borderColor: palette.border,
                          opacity: pending ? 0.6 : 1,
                        }}
                      >
                        {pending ? (
                          <ActivityIndicator
                            size="small"
                            color={palette.primary}
                          />
                        ) : (
                          <Feather
                            name="chevron-down"
                            size={16}
                            color={palette.primary}
                          />
                        )}
                        <Text
                          variant="bodySmall"
                          weight="medium"
                          style={{ fontSize: 12, color: palette.textSecondary }}
                        >
                          {t('common.more', { defaultValue: 'Load more' })}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Screen>
  );
};

export default History;