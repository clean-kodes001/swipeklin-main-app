// Customer/src/components/History/HistoryDetailsScreen.tsx
import React, { useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  Alert,
  StyleSheet,
  Pressable,
  Image,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { Text, Button, Screen, AppBar, Avatar } from '@ui';
import { useTheme } from '@theme';
import type { MainStackParamList } from '../../navigation/types';
import { generateReceipt } from '../../lib/media/generateReceipt';
import ReceiptView from './ReceiptView';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'HistoryDetails'>;

const { width: SCREEN_W } = Dimensions.get('window');
const BRAND = '#5143d9';

/* ───────── helpers ───────── */

const safeTime = (value: any) => {
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
};

const formatDateTime = (value: any) => {
  if (!safeTime(value)) return '—';
  const d = new Date(value);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDate = (value: any) => {
  if (!safeTime(value)) return '—';
  const d = new Date(value);
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const calcTimeEst = (minutes: any) => {
  const m = Number(minutes);
  if (!Number.isFinite(m) || m <= 0) return '—';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
};

const formatCount = (value: any): string => {
  if (value === null || value === undefined || value === '') return '0';
  if (typeof value === 'number') return value > 0 ? String(value) : '0';
  if (typeof value === 'string') {
    const n = Number(value);
    if (Number.isFinite(n)) return n > 0 ? String(n) : '0';
    return value;
  }
  return String(value);
};

/** Full name from a cleaner/user object (supports camelCase + snake_case). */
const fullName = (u: any): string => {
  if (!u) return '';
  const first = u.firstName ?? u.first_name ?? '';
  const last = u.lastName ?? u.last_name ?? '';
  const joined = `${first} ${last}`.trim();
  return joined || u.name || '';
};

const avatarOf = (u: any): string | null =>
  u?.avatar ?? u?.image ?? u?.avatar_url ?? null;

/** Map the top-level string status (cancelled, ended, ...) to the numeric status. */
const STATUS_STRING_TO_NUM: Record<string, number> = {
  pending: 0,
  active: 1,
  inactive: 2,
  arrived: 3,
  started: 4,
  cancelled: 5,
  ended: 7,
  no_cleaner_found: 8,
  declined: 9,
  amended: 11,
};

/* ───────── layout primitives ───────── */

const useTokens = () => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return {
    colors,
    spacing,
    radius,
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius?.lg ?? 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
      padding: spacing.lg ?? 16,
    } as const,
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.divider,
      marginVertical: spacing.md ?? 12,
    } as const,
  };
};

const Card: React.FC<{ children: React.ReactNode; style?: any }> = ({ children, style }) => {
  const { card } = useTokens();
  return <View style={[card, style]}>{children}</View>;
};

const Divider = () => {
  const { divider } = useTokens();
  return <View style={divider} />;
};

const SectionHeader: React.FC<{ icon: any; title: string; right?: React.ReactNode }> = ({
  icon,
  title,
  right,
}) => {
  const { colors, spacing } = useTokens();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.md ?? 12,
        gap: spacing.sm ?? 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm ?? 8, flex: 1 }}>
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 9,
            backgroundColor: `${BRAND}14`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name={icon} size={14} color={BRAND} />
        </View>
        <Text
          style={{
            fontSize: 15,
            fontWeight: '700',
            color: colors.textPrimary,
            letterSpacing: -0.1,
          }}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
};

const KeyValue: React.FC<{ title: string; value: any; align?: 'left' | 'right' }> = ({
  title,
  value,
  align = 'left',
}) => {
  const { colors } = useTokens();
  const display =
    value === null || value === undefined || value === '' ? '—' : String(value);
  return (
    <View
      style={{
        flex: 1,
        gap: 4,
        alignItems: align === 'right' ? 'flex-end' : 'flex-start',
      }}
    >
      <Text
        style={{
          fontSize: 11,
          color: colors.textMuted,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          fontWeight: '600',
        }}
        numberOfLines={1}
      >
        {title}
      </Text>
      <Text
        style={{
          fontSize: 15,
          fontWeight: '700',
          color: colors.textPrimary,
          textAlign: align === 'right' ? 'right' : 'left',
        }}
        numberOfLines={2}
      >
        {display}
      </Text>
    </View>
  );
};

const Row2: React.FC<{ left: React.ReactNode; right?: React.ReactNode }> = ({ left, right }) => {
  const { spacing } = useTokens();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md ?? 12,
      }}
    >
      {left}
      {right ?? <View style={{ flex: 1 }} />}
    </View>
  );
};

/* ───────── main screen ───────── */

export default function HistoryDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { t } = useTranslation();

  const [showAmends, setShowAmends] = useState(false);
  const [generatingReceipt, setGeneratingReceipt] = useState(false);
  const receiptRef = useRef<any>(null);

  const rawItem: any =
    (route.params as any)?.booking ??
    (route.params as any)?.item ??
    null;

  /**
   * The booking object arrives in two shapes:
   *  - top-level: camelCase summary (cleanType, createdAt, cleaner, status as string, ...)
   *  - raw:       full snake_case payload (clean_type, created_at, country, location,
   *               clean_cleaners, cancelled_by, amount, status as number, ...)
   * Normalise into one flat object so the rest of the screen reads a single shape.
   */
  const item: any = useMemo(() => {
    if (!rawItem) return null;
    const raw = rawItem.raw ?? {};

    const numericStatus =
      typeof raw.status === 'number'
        ? raw.status
        : typeof rawItem.rawStatus === 'number'
        ? rawItem.rawStatus
        : typeof rawItem.status === 'string'
        ? STATUS_STRING_TO_NUM[rawItem.status] ?? 0
        : Number(rawItem.status ?? 0) || 0;

    return {
      // start from raw so snake_case detail fields are available
      ...raw,
      // overlay the camelCase summary fields (may be fresher / top-level only)
      ...rawItem,
      // explicit normalisations
      status: numericStatus,
      rawStatus: rawItem.rawStatus ?? numericStatus,
      clean_type: raw.clean_type ?? rawItem.cleanType ?? null,
      created_at: raw.created_at ?? rawItem.createdAt ?? null,
      scheduled_for: raw.scheduled_for ?? rawItem.scheduledFor ?? null,
      amount: raw.amount ?? rawItem.totalAmount ?? 0,
      // cleaner: prefer top-level camelCase (already populated), fall back to raw
      cleaner: rawItem.cleaner ?? raw.cleaner ?? null,
      // clean_cleaners / amends: raw only
      clean_cleaners: Array.isArray(raw.clean_cleaners) ? raw.clean_cleaners : [],
      clean_amends: Array.isArray(raw.clean_amends) ? raw.clean_amends : [],
      clean_amend: raw.clean_amend ?? null,
      cancelled_by: raw.cancelled_by ?? null,
      country: raw.country ?? null,
      location: raw.location ?? rawItem.address ?? '',
      images_link: raw.images_link ?? [],
      extras: raw.extras ?? {},
      // keep the raw reference for downstream consumers (e.g. ReceiptView)
      raw,
    };
  }, [rawItem]);

  /* ─── Guard ─── */
  if (!item?.id) {
    return (
      <Screen padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <AppBar
            title={t('history.details', { defaultValue: 'History details' })}
            onBack={() => navigation.goBack()}
          />
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
          <Feather name="alert-circle" size={48} color={colors.textMuted} />
          <Text style={{ fontSize: 16, fontWeight: '700', marginTop: spacing.md }}>
            {t('history.not_available', { defaultValue: 'History not available' })}
          </Text>
          <Button
            label={t('common.go_back', { defaultValue: 'Go back' })}
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ marginTop: spacing.lg, minWidth: 160 }}
          />
        </View>
      </Screen>
    );
  }

  /* ─── Amends ─── */
  const cleanAmends = Array.isArray(item?.clean_amends)
    ? item.clean_amends
    : item?.clean_amend
    ? [item.clean_amend]
    : [];

  const latestAcceptedAmend = cleanAmends.reduce((acc: any, current: any) => {
    if (current?.status !== 1) return acc;
    if (!acc) return current;
    const cur = safeTime(current?.updated_at ?? current?.created_at);
    const prev = safeTime(acc?.updated_at ?? acc?.created_at);
    return cur >= prev ? current : acc;
  }, null);

  const effectiveRequest = latestAcceptedAmend ?? item;
  const hasPendingAmend = cleanAmends.some((a: any) => a?.status === 0);
  const showInitialRequestAtBottom = Boolean(latestAcceptedAmend);

  const requestCurrency =
    effectiveRequest?.country?.currency ?? item?.country?.currency ?? '';

  /* ─── Status ─── */
  const statusLabel = (s: number) => {
    switch (s) {
      case 1: return t('history.status_active', { defaultValue: 'Active' });
      case 2: return t('history.status_inactive', { defaultValue: 'Inactive' });
      case 3: return t('history.status_arrived', { defaultValue: 'Arrived' });
      case 4: return t('history.status_started', { defaultValue: 'Started' });
      case 5:
      case 6:
      case 12: return t('history.status_cancelled', { defaultValue: 'Cancelled' });
      case 7: return t('history.status_ended', { defaultValue: 'Ended' });
      case 8: return t('history.status_no_cleaner_found', { defaultValue: 'No cleaner found' });
      case 9: return t('history.status_declined', { defaultValue: 'Declined' });
      case 10: return t('history.status_ended', { defaultValue: 'Ended' });
      case 11: return t('history.status_amended', { defaultValue: 'Amended' });
      default: return t('history.status_pending', { defaultValue: 'Pending' });
    }
  };

  const statusAccent = (s: number) => {
    switch (s) {
      case 1: return '#10B981';
      case 2: return '#8B5CF6';
      case 3: return '#06B6D4';
      case 4: return '#10B981';
      case 5:
      case 6:
      case 9:
      case 12: return '#EF4444';
      case 7:
      case 10: return '#10B981';
      case 8: return '#6B7280';
      case 11: return '#F59E0B';
      default: return '#F59E0B';
    }
  };

  const accent = statusAccent(Number(item.status ?? 0));

  /* ─── Cancellation data ─── */
  const cancelledStatuses = [5, 6, 9];
  const isCancelled = cancelledStatuses.includes(Number(item?.status));

  // The cancelled_by flag lives on the item root (raw).
  const cancelledBy =
    item?.cancelled_by === 'user'
      ? t('history.cancelled_by_user', { defaultValue: 'You' })
      : item?.cancelled_by === 'cleaner'
      ? t('history.cancelled_by_cleaner', { defaultValue: 'Cleaner' })
      : null;

  // Find a cleaner entry that actually has status timing data to derive the stage.
  const matchedCleaner = (item?.clean_cleaners ?? []).find(
    (c: any) => c?.status_time && Object.keys(c.status_time).length > 0,
  );

  const getCancellationStage = (statusTime: any) => {
    if (!statusTime) return null;
    if (statusTime.t4) return t('history.stage_during_cleaning', { defaultValue: 'During cleaning' });
    if (statusTime.t3) return t('history.stage_after_arrival', { defaultValue: 'After arrival' });
    if (statusTime.t1) return t('history.stage_after_matching', { defaultValue: 'After matching' });
    return null;
  };

  const getTimeCleaning = (statusTime: any, updatedAt: any) => {
    const t4 = statusTime?.t4;
    if (!t4) return null;
    const t5 = statusTime?.t5;
    const start = new Date(t4).getTime();
    const end = new Date(t5 || updatedAt).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    const diffMs = Math.max(0, end - start);
    const seconds = Math.floor(diffMs / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const rem = seconds % 60;
    if (minutes < 60) return `${minutes}m ${rem}s`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
  };

  const cancellationStage = isCancelled
    ? getCancellationStage(matchedCleaner?.status_time)
    : null;

  const cancellationTimeSpent =
    cancellationStage === t('history.stage_during_cleaning', { defaultValue: 'During cleaning' })
      ? getTimeCleaning(matchedCleaner?.status_time, item?.updated_at)
      : null;

  const cancellationPenalty =
    Number(item?.amount_charged) > 0
      ? `${item?.country?.currency} ${Number(item?.amount_charged).toFixed(2)}`
      : Number(item?.penalty_outstanding) > 0
      ? `${item?.country?.currency} ${Number(item?.penalty_outstanding).toFixed(2)} — ${t(
          'history.cancellation_penalty_pending',
          { defaultValue: 'pending' },
        )}`
      : t('history.cancellation_penalty_none', { defaultValue: 'No charge' });

  /* ─── Cleaner info (uses item.cleaner, NOT item.cleaners) ─── */
  const primaryCleaner = item?.cleaner ?? null;
  const primaryCleanerName = fullName(primaryCleaner);
  const primaryCleanerAvatar = avatarOf(primaryCleaner);
  const primaryCleanerRating = Number(primaryCleaner?.rating ?? 0);
  const primaryCleanerJobs = Number(primaryCleaner?.completedJobs ?? 0);

  /* ─── Amend status meta ─── */
  const amendStatusMeta = (status: number) => {
    if (status === 1)
      return {
        label: t('history.amend_status_accepted', { defaultValue: 'Accepted' }),
        color: '#10B981',
        bg: '#ECFDF5',
      };
    if (status === 2)
      return {
        label: t('history.amend_status_declined', { defaultValue: 'Declined' }),
        color: '#EF4444',
        bg: '#FEF2F2',
      };
    return {
      label: t('history.amend_status_pending', { defaultValue: 'Pending' }),
      color: '#D97706',
      bg: '#FFF7E0',
    };
  };

  /* ─── Actions ─── */
  const handleDownloadReceipt = useCallback(async () => {
    setGeneratingReceipt(true);
    try {
      await generateReceipt(receiptRef, t);
    } catch {
      Alert.alert('', t('history.receipt_error', { defaultValue: 'Could not generate receipt' }));
    } finally {
      setGeneratingReceipt(false);
    }
  }, [t]);

  const goToImages = (startIndex: number) => {
    const images = (item?.images_link ?? []).map((uri: string) => ({ uri }));
    (navigation as any).navigate?.('viewimages', {
      images,
      type: 1,
      startIndex,
    });
  };

  /* ─── Render ─── */
  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('history.history_details', { defaultValue: 'History details' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.xxl ?? 48,
          gap: spacing.md ?? 12,
        }}
      >
        {/* ═══════════ HERO HEADER ═══════════ */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md ?? 12 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: `${accent}15`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialCommunityIcons name="broom" size={22} color={accent} />
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '700',
                  color: colors.textPrimary,
                  letterSpacing: -0.2,
                }}
                numberOfLines={2}
              >
                {effectiveRequest?.clean_type?.name ?? item?.clean_type?.name ?? 'Cleaning'}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: colors.textMuted,
                  marginTop: 3,
                  fontWeight: '500',
                }}
              >
                {formatDate(item?.created_at)}
              </Text>
            </View>

            <View
              style={{
                backgroundColor: `${accent}18`,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 8,
                flexShrink: 0,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  color: accent,
                  fontWeight: '700',
                  letterSpacing: 0.3,
                }}
                numberOfLines={1}
              >
                {statusLabel(Number(item.status))}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 8,
              marginTop: spacing.md ?? 12,
            }}
          >
            <Feather name="map-pin" size={13} color={colors.textMuted} style={{ marginTop: 2 }} />
            <Text
              style={{ flex: 1, fontSize: 13, lineHeight: 19, color: colors.textSecondary }}
              numberOfLines={3}
            >
              {effectiveRequest?.location ?? item?.location ?? '—'}
            </Text>
          </View>

          {hasPendingAmend && (
            <View
              style={{
                alignSelf: 'flex-start',
                marginTop: spacing.sm ?? 8,
                backgroundColor: '#FFF7E0',
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 11, color: '#D97706', fontWeight: '600' }}>
                {t('historyItem.pending_amendment', { defaultValue: 'Pending amendment' })}
              </Text>
            </View>
          )}

          <Divider />

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: spacing.md ?? 12,
            }}
          >
            <View style={{ flexShrink: 1 }}>
              <Text
                style={{
                  fontSize: 10,
                  color: colors.textMuted,
                  letterSpacing: 0.5,
                  textTransform: 'uppercase',
                  fontWeight: '600',
                }}
              >
                {t('history.price_tax_inclusive', { defaultValue: 'Total (tax incl.)' })}
              </Text>
              <Text
                style={{
                  fontSize: 26,
                  fontWeight: '800',
                  color: colors.textPrimary,
                  letterSpacing: -0.5,
                  marginTop: 2,
                }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {requestCurrency}{' '}
                {Number(effectiveRequest?.amount ?? item?.amount ?? 0).toFixed(2)}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              {Number(item?.amount_charged) > 0 && item?.status !== 8 && !isCancelled && (
                <Text style={{ fontSize: 11, color: colors.textMuted }}>
                  {t('history.price_charged', { defaultValue: 'Charged' })}:{' '}
                  <Text style={{ fontWeight: '700', color: colors.textSecondary }}>
                    {item?.country?.currency} {Number(item?.amount_charged).toFixed(2)}
                  </Text>
                </Text>
              )}
              {Number(item?.tip_amount) > 0 && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: '#F59E0B14',
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                  }}
                >
                  <MaterialCommunityIcons name="hand-coin" size={11} color="#D97706" />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#D97706' }}>
                    {t('history.tip', { defaultValue: 'Tip' })} {item?.country?.currency}{' '}
                    {Number(item?.tip_amount).toFixed(2)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </Card>

        {/* ═══════════ CLEANER CARD (item.cleaner) ═══════════ */}
        {primaryCleaner && (
          <Card>
            <SectionHeader
              icon="user"
              title={t('history.fields.cleaner', { defaultValue: 'Your cleaner' })}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md ?? 12 }}>
              <Avatar name={primaryCleanerName || 'C'} uri={primaryCleanerAvatar} size={52} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: colors.textPrimary,
                    textTransform: 'capitalize',
                  }}
                  numberOfLines={1}
                >
                  {primaryCleanerName || '—'}
                </Text>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    marginTop: 4,
                  }}
                >
                  {primaryCleanerRating > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="star" size={12} color="#F8C22E" />
                      <Text
                        style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600' }}
                      >
                        {primaryCleanerRating.toFixed(1)}
                      </Text>
                    </View>
                  )}
                  {primaryCleanerJobs > 0 && (
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {t('history.jobs_completed', {
                        defaultValue: '{{count}} jobs',
                        count: primaryCleanerJobs,
                      })}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          </Card>
        )}

        {/* ═══════════ REQUEST DETAILS ═══════════ */}
        <Card>
          <SectionHeader
            icon="file-text"
            title={t('history.request_details', { defaultValue: 'Request details' })}
          />

          <Row2
            left={
              <KeyValue
                title={t('history.type_of_cleaning', { defaultValue: 'Type of cleaning' })}
                value={effectiveRequest?.clean_type?.name ?? item?.clean_type?.name}
              />
            }
            right={
              <KeyValue
                title={t('history.cleaners', { defaultValue: 'Cleaners' })}
                value={formatCount(effectiveRequest?.cleaners ?? item?.cleaners)}
                align="right"
              />
            }
          />

          <Divider />

          <Row2
            left={
              <KeyValue
                title={t('history.bedrooms', { defaultValue: 'Bedrooms' })}
                value={formatCount(effectiveRequest?.bedrooms ?? item?.bedrooms)}
              />
            }
            right={
              <KeyValue
                title={t('history.washrooms', { defaultValue: 'Washrooms' })}
                value={formatCount(effectiveRequest?.washrooms ?? item?.washrooms)}
                align="right"
              />
            }
          />

          <Row2
            left={
              <KeyValue
                title={t('history.kitchens', { defaultValue: 'Kitchens' })}
                value={formatCount(effectiveRequest?.kitchens ?? item?.kitchens)}
              />
            }
            right={
              <KeyValue
                title={t('history.other_rooms', { defaultValue: 'Other rooms' })}
                value={formatCount(effectiveRequest?.otherrooms ?? item?.otherrooms)}
                align="right"
              />
            }
          />

          <Row2
            left={
              <KeyValue
                title={t('history.living_rooms', { defaultValue: 'Living rooms' })}
                value={formatCount(effectiveRequest?.livingrooms ?? item?.livingrooms)}
              />
            }
            right={
              <KeyValue
                title={t('history.dinning_rooms', { defaultValue: 'Dining rooms' })}
                value={formatCount(effectiveRequest?.dinningrooms ?? item?.dinningrooms)}
                align="right"
              />
            }
          />

          <Row2
            left={
              <KeyValue
                title={t('history.laundry_rooms', { defaultValue: 'Laundry rooms' })}
                value={formatCount(effectiveRequest?.laundryrooms ?? item?.laundryrooms)}
              />
            }
            right={
              <KeyValue
                title={t('history.office_den_rooms', { defaultValue: 'Office / den' })}
                value={formatCount(effectiveRequest?.officerooms ?? item?.officerooms)}
                align="right"
              />
            }
          />

          <Divider />

          <Row2
            left={
              <KeyValue
                title={t('history.creation_date', { defaultValue: 'Creation date' })}
                value={formatDate(item?.created_at)}
              />
            }
            right={
              <KeyValue
                title={t('history.occurrence', { defaultValue: 'Occurrence' })}
                value={
                  item?.occrence
                    ? t('history.re_occurring', { defaultValue: 'Recurring' })
                    : t('history.one_time', { defaultValue: 'One time' })
                }
                align="right"
              />
            }
          />
        </Card>

        {/* ═══════════ EXTRAS ═══════════ */}
        <Card>
          <SectionHeader
            icon="plus-square"
            title={t('history.extras_title', { defaultValue: 'Extras' })}
          />

          <Row2
            left={
              <KeyValue
                title={t('history.extras_fridge', { defaultValue: 'Refrigerators' })}
                value={formatCount(
                  effectiveRequest?.extras?.refridgerator ?? item?.extras?.refridgerator,
                )}
              />
            }
            right={
              <KeyValue
                title={t('history.extras_stove', { defaultValue: 'Stoves' })}
                value={formatCount(effectiveRequest?.extras?.stove ?? item?.extras?.stove)}
                align="right"
              />
            }
          />

          <Row2
            left={
              <KeyValue
                title={t('history.extras_dishwasher', { defaultValue: 'Dishwashers' })}
                value={formatCount(
                  effectiveRequest?.extras?.dish_washer ?? item?.extras?.dish_washer,
                )}
              />
            }
            right={
              <KeyValue
                title={t('history.extras_microwave', { defaultValue: 'Microwaves' })}
                value={formatCount(
                  effectiveRequest?.extras?.microwave ?? item?.extras?.microwave,
                )}
                align="right"
              />
            }
          />

          {(effectiveRequest?.notes ?? item?.notes) ? (
            <>
              <Divider />
              <KeyValue
                title={t('history.notes', { defaultValue: 'Notes' })}
                value={effectiveRequest?.notes ?? item?.notes}
              />
            </>
          ) : null}
        </Card>

        {/* ═══════════ CANCELLATION ═══════════ */}
        {isCancelled && cancelledBy != null && (
          <View
            style={{
              backgroundColor: '#FEF2F2',
              borderRadius: 18,
              padding: spacing.lg ?? 16,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: '#FECACA',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm ?? 8,
                marginBottom: spacing.md ?? 12,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  backgroundColor: '#FEE2E2',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather name="x-circle" size={14} color="#EF4444" />
              </View>
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#991B1B' }}>
                {t('history.cancellation_stage', { defaultValue: 'Cancellation' })}
              </Text>
            </View>

            <Row2
              left={
                <KeyValue
                  title={t('history.cancelled_by', { defaultValue: 'Cancelled by' })}
                  value={cancelledBy}
                />
              }
              right={
                cancellationStage != null ? (
                  <KeyValue
                    title={t('history.cancellation_stage', { defaultValue: 'Stage' })}
                    value={cancellationStage}
                    align="right"
                  />
                ) : (
                  <View style={{ flex: 1 }} />
                )
              }
            />

            <View style={{ height: spacing.sm ?? 8 }} />

            <Row2
              left={
                cancellationTimeSpent != null ? (
                  <KeyValue
                    title={t('history.time_cleaning', { defaultValue: 'Time cleaning' })}
                    value={cancellationTimeSpent}
                  />
                ) : (
                  <View style={{ flex: 1 }} />
                )
              }
              right={
                <KeyValue
                  title={t('history.cancellation_penalty', { defaultValue: 'Penalty' })}
                  value={cancellationPenalty}
                  align="right"
                />
              }
            />
          </View>
        )}

        {/* ═══════════ AMENDMENTS ═══════════ */}
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <Pressable
            onPress={() => setShowAmends(prev => !prev)}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingVertical: spacing.lg ?? 16,
              paddingHorizontal: spacing.lg ?? 16,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm ?? 8 }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  backgroundColor: `${BRAND}14`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather name="edit-3" size={14} color={BRAND} />
              </View>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                {t('history.amendments_heading', { defaultValue: 'Amendments' })}
              </Text>
              <View
                style={{
                  backgroundColor: '#F3F4F6',
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  borderRadius: 999,
                  minWidth: 20,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
                  {cleanAmends.length}
                </Text>
              </View>
              {hasPendingAmend && (
                <View
                  style={{
                    backgroundColor: '#FFF7E0',
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 10, color: '#D97706', fontWeight: '700' }}>
                    {t('historyItem.pending', { defaultValue: 'PENDING' })}
                  </Text>
                </View>
              )}
            </View>
            <MaterialCommunityIcons
              name={showAmends ? 'chevron-up' : 'chevron-down'}
              color={colors.textMuted}
              size={22}
            />
          </Pressable>

          {showAmends && (
            <View
              style={{
                paddingHorizontal: spacing.lg ?? 16,
                paddingBottom: spacing.lg ?? 16,
                paddingTop: 4,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.divider,
              }}
            >
              {cleanAmends.length < 1 ? (
                <Text
                  style={{
                    fontSize: 13,
                    color: colors.textMuted,
                    marginTop: spacing.md ?? 12,
                  }}
                >
                  {t('historyItem.no_amendments', { defaultValue: 'No amendments' })}
                </Text>
              ) : (
                <>
                  {showInitialRequestAtBottom && (
                    <AmendBlock
                      title={t('history.initial_request', { defaultValue: 'Initial request' })}
                      meta={{
                        label: t('history.original_label', { defaultValue: 'Original' }),
                        color: colors.textSecondary,
                        bg: '#F3F4F6',
                      }}
                      source={item}
                      currency={item?.country?.currency ?? ''}
                      t={t}
                      marginTop={spacing.md ?? 12}
                    />
                  )}
                  {[...cleanAmends]
                    .sort(
                      (a: any, b: any) =>
                        new Date(a?.created_at || a?.updated_at || 0).getTime() -
                        new Date(b?.created_at || b?.updated_at || 0).getTime(),
                    )
                    .map((amend: any, index: number) => {
                      const meta = amendStatusMeta(amend?.status);
                      return (
                        <AmendBlock
                          key={amend?.id ?? index}
                          title={`${t('history.amend_number', {
                            defaultValue: 'Amendment',
                          })} ${index + 1}`}
                          meta={meta}
                          source={amend}
                          currency={amend?.country?.currency ?? item?.country?.currency ?? ''}
                          t={t}
                          marginTop={spacing.md ?? 12}
                        />
                      );
                    })}
                </>
              )}
            </View>
          )}
        </Card>

        {/* ═══════════ PROPERTY IMAGES ═══════════ */}
        <Card>
          <SectionHeader
            icon="image"
            title={t('history.property_images', { defaultValue: 'Property images' })}
            right={
              item?.images_link?.length > 0 ? (
                <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textMuted }}>
                  {item.images_link.length}
                </Text>
              ) : undefined
            }
          />
          {item?.images_link && item.images_link.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {item.images_link.map((uri: string, index: number) => (
                <Pressable key={index} onPress={() => goToImages(index)}>
                  <View
                    style={{
                      borderRadius: 12,
                      overflow: 'hidden',
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: colors.divider,
                    }}
                  >
                    <Image
                      source={{ uri }}
                      style={{
                        width: Math.min(140, SCREEN_W * 0.36),
                        height: 100,
                        backgroundColor: colors.surfaceMuted ?? '#E5E7EB',
                      }}
                    />
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <Text style={{ fontSize: 13, color: colors.textMuted }}>
              {t('history.no_images', { defaultValue: 'No images' })}
            </Text>
          )}
        </Card>

        {/* ═══════════ REVIEWS ═══════════ */}
        <Card>
          <SectionHeader
            icon="star"
            title={t('history.reviews', { defaultValue: 'Reviews' })}
          />

          {item?.clean_cleaners && item.clean_cleaners.length > 0 ? (
            item.clean_cleaners.map((cc: any, index: number) => {
              const review = cc?.review;
              const user = cc?.user;
              if (!review) {
                return (
                  <Text key={index} style={{ fontSize: 13, color: colors.textMuted }}>
                    {t('history.no_review', { defaultValue: 'No review' })}
                  </Text>
                );
              }
              const name = fullName(user);
              return (
                <View
                  key={index}
                  style={{
                    marginTop: index > 0 ? spacing.lg ?? 16 : 0,
                    paddingTop: index > 0 ? spacing.lg ?? 16 : 0,
                    borderTopWidth: index > 0 ? StyleSheet.hairlineWidth : 0,
                    borderTopColor: colors.divider,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md ?? 12 }}>
                    <Avatar name={name || 'C'} uri={avatarOf(user)} size={44} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '700',
                          color: colors.textPrimary,
                          textTransform: 'capitalize',
                        }}
                        numberOfLines={1}
                      >
                        {name || '—'}
                      </Text>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          marginTop: 4,
                        }}
                      >
                        <View style={{ flexDirection: 'row', gap: 1 }}>
                          {[1, 2, 3, 4, 5].map(n => (
                            <Ionicons
                              key={n}
                              name={n <= Number(review?.rating) ? 'star' : 'star-outline'}
                              size={13}
                              color="#F8C22E"
                            />
                          ))}
                        </View>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: colors.textPrimary,
                          }}
                        >
                          {Number(review?.rating ?? 0).toFixed(1)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {!!review?.comment && (
                    <Text
                      style={{
                        fontSize: 13,
                        lineHeight: 19,
                        color: colors.textSecondary,
                        marginTop: 10,
                      }}
                    >
                      {review.comment}
                    </Text>
                  )}

                  {!!review?.created_at && (
                    <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 8 }}>
                      {formatDateTime(review.created_at)}
                    </Text>
                  )}
                </View>
              );
            })
          ) : (
            <Text style={{ fontSize: 13, color: colors.textMuted }}>
              {t('history.no_review', { defaultValue: 'No review' })}
            </Text>
          )}
        </Card>

        {/* ═══════════ Receipt (hidden) ═══════════ */}
        <View style={{ position: 'absolute', top: -9999, left: -9999 }}>
          <ReceiptView ref={receiptRef} item={item} effectiveRequest={effectiveRequest} t={t} />
        </View>

        {/* ═══════════ DOWNLOAD RECEIPT ═══════════ */}
        <Button
          label={
            generatingReceipt
              ? t('history.generating_receipt', { defaultValue: 'Generating receipt…' })
              : t('history.download_receipt', { defaultValue: 'Download Receipt' })
          }
          onPress={handleDownloadReceipt}
          loading={generatingReceipt}
          disabled={generatingReceipt}
          size="lg"
          style={{ marginTop: 4 }}
        />
      </ScrollView>
    </Screen>
  );
}

/* ───────── Amend block ───────── */

const AmendBlock: React.FC<{
  title: string;
  meta: { label: string; color: string; bg: string };
  source: any;
  currency: string;
  t: (k: string, o?: any) => string;
  marginTop?: number;
}> = ({ title, meta, source, currency, t, marginTop = 12 }) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <View
      style={{
        marginTop,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.divider,
        borderRadius: radius?.md ?? 12,
        padding: spacing.md ?? 12,
        backgroundColor: colors.surface,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: spacing.md ?? 12,
          gap: spacing.sm ?? 8,
        }}
      >
        <Text
          style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, flex: 1 }}
          numberOfLines={1}
        >
          {title}
        </Text>
        <View
          style={{
            backgroundColor: meta.bg,
            paddingVertical: 4,
            paddingHorizontal: 10,
            borderRadius: 999,
            flexShrink: 0,
          }}
        >
          <Text style={{ fontSize: 11, color: meta.color, fontWeight: '700' }}>
            {meta.label}
          </Text>
        </View>
      </View>

      <Row2
        left={
          <KeyValue
            title={t('history.created', { defaultValue: 'Created' })}
            value={formatDateTime(source?.created_at)}
          />
        }
        right={
          <KeyValue
            title={t('history.updated', { defaultValue: 'Updated' })}
            value={formatDateTime(source?.updated_at)}
            align="right"
          />
        }
      />

      <Divider />

      <Row2
        left={
          <KeyValue
            title={t('history.duration', { defaultValue: 'Duration' })}
            value={calcTimeEst(source?.duration)}
          />
        }
        right={
          <KeyValue
            title={t('history.price', { defaultValue: 'Price' })}
            value={`${currency} ${Number(source?.amount ?? 0).toFixed(2)}`}
            align="right"
          />
        }
      />

      <Divider />

      <Row2
        left={
          <KeyValue
            title={t('history.bedrooms', { defaultValue: 'Bedrooms' })}
            value={formatCount(source?.bedrooms)}
          />
        }
        right={
          <KeyValue
            title={t('history.washrooms', { defaultValue: 'Washrooms' })}
            value={formatCount(source?.washrooms)}
            align="right"
          />
        }
      />

      <Row2
        left={
          <KeyValue
            title={t('history.kitchens', { defaultValue: 'Kitchens' })}
            value={formatCount(source?.kitchens)}
          />
        }
        right={
          <KeyValue
            title={t('history.other_rooms', { defaultValue: 'Other rooms' })}
            value={formatCount(source?.otherrooms)}
            align="right"
          />
        }
      />

      <Row2
        left={
          <KeyValue
            title={t('history.living_rooms', { defaultValue: 'Living rooms' })}
            value={formatCount(source?.livingrooms)}
          />
        }
        right={
          <KeyValue
            title={t('history.dinning_rooms', { defaultValue: 'Dining rooms' })}
            value={formatCount(source?.dinningrooms)}
            align="right"
          />
        }
      />

      <Row2
        left={
          <KeyValue
            title={t('history.laundry_rooms', { defaultValue: 'Laundry rooms' })}
            value={formatCount(source?.laundryrooms)}
          />
        }
        right={
          <KeyValue
            title={t('history.office_den_rooms', { defaultValue: 'Office / den' })}
            value={formatCount(source?.officerooms)}
            align="right"
          />
        }
      />

      <Divider />

      <Row2
        left={
          <KeyValue
            title={t('history.extras_fridge', { defaultValue: 'Refrigerators' })}
            value={formatCount(source?.extras?.refridgerator)}
          />
        }
        right={
          <KeyValue
            title={t('history.extras_stove', { defaultValue: 'Stoves' })}
            value={formatCount(source?.extras?.stove)}
            align="right"
          />
        }
      />

      <Row2
        left={
          <KeyValue
            title={t('history.extras_dishwasher', { defaultValue: 'Dishwashers' })}
            value={formatCount(source?.extras?.dish_washer)}
          />
        }
        right={
          <KeyValue
            title={t('history.extras_microwave', { defaultValue: 'Microwaves' })}
            value={formatCount(source?.extras?.microwave)}
            align="right"
          />
        }
      />

      {!!source?.ammendment_comment && (
        <>
          <Divider />
          <KeyValue
            title={t('history.comment', { defaultValue: 'Comment' })}
            value={source.ammendment_comment}
          />
        </>
      )}
    </View>
  );
};