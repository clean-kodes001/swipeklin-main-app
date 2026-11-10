// src/components/History/HistoryCard.tsx
import React, { useEffect, useRef, useMemo } from 'react';
import {
  TouchableOpacity,
  View,
  Animated,
  Easing,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Pill, Avatar } from '../../ui';
import { formatDate, formatCurrency, safeCurrencyCode } from '../../lib/format';
import { getCleanStatusMeta } from '../../domain/constants/statuses';
import type { Booking } from '../../domain/models/booking';

interface Props {
  item: Booking;
  onPress?: () => void;
  /** Delay before the intro animation starts (ms). Use index * 60 for stagger. */
  index?: number;
}

const STATUS_ACCENT: Record<number, string> = {
  0: '#F59E0B',
  1: '#3B82F6',
  2: '#8B5CF6',
  3: '#06B6D4',
  4: '#10B981',
  5: '#EF4444',
  6: '#EF4444',
  7: '#10B981',
  8: '#6B7280',
  9: '#EF4444',
  10: '#10B981',
  12: '#EF4444',
};

const CURRENCY_FALLBACK = 'CAD';

const HistoryCard: React.FC<Props> = ({ item, onPress, index = 0 }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  // ── Intro animation ───────────────────────────────────────
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 360,
        delay: Math.min(index, 8) * 60,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        delay: Math.min(index, 8) * 60,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, opacity, translateY]);

  const raw = (item as any).raw ?? {};

  const rawStatus = Number(
    (item as any).rawStatus ??
      (typeof item.status === 'number' ? item.status : raw.status ?? 0),
  );
  const statusMeta = getCleanStatusMeta(rawStatus);
  const statusLabel = t(statusMeta.labelKey, {
    defaultValue: statusMeta.labelDefault,
  });
  const accent = STATUS_ACCENT[rawStatus] ?? colors.primary;

  // ── Money ─────────────────────────────────────────────────
  const currency = useMemo(
    () =>
      safeCurrencyCode(
        item.currency ?? raw?.country?.currency,
        CURRENCY_FALLBACK,
      ),
    [item.currency, raw?.country?.currency],
  );

  const paidAmount = Number(
    raw?.amount_charged ?? raw?.amount_discounted ?? item.totalAmount ?? 0,
  );
  const originalAmount = Number(raw?.amount_original ?? item.totalAmount ?? 0);
  const savedAmount = Number(raw?.amount_saved ?? 0);
  const hasDiscount =
    (!!raw?.is_discounted || savedAmount > 0) &&
    originalAmount > paidAmount + 0.001;

  // ── Tip ───────────────────────────────────────────────────
  const tipAmount = Number(
    raw?.tip_amount ??
      raw?.amount_tip ??
      raw?.tip ??
      (item as any)?.tip_amount ??
      (item as any)?.tip ??
      0,
  );
  const tipPercentRaw =
    raw?.tip_percentage ?? (item as any)?.tip_percentage ?? null;
  const tipPercent = Number(tipPercentRaw);
  const hasTip = Number.isFinite(tipAmount) && tipAmount > 0.001;

  // ── Scope ─────────────────────────────────────────────────
  const roomBits: string[] = [];
  const r = (item.rooms ?? {}) as any;
  if (r.bedrooms) roomBits.push(`${r.bedrooms} bed`);
  if (r.washrooms) roomBits.push(`${r.washrooms} bath`);
  if (r.kitchens) roomBits.push(`${r.kitchens} kitchen`);
  if (r.livingRooms) roomBits.push(`${r.livingRooms} living`);
  if (r.diningRooms) roomBits.push(`${r.diningRooms} dining`);
  if (r.laundryRooms) roomBits.push(`${r.laundryRooms} laundry`);
  if (r.officeRooms) roomBits.push(`${r.officeRooms} office`);
  if (r.otherRooms) roomBits.push(`${r.otherRooms} other`);

  // ── Duration ──────────────────────────────────────────────
  const durationMin = Number(raw?.duration ?? 0);
  const durationLabel = durationMin
    ? durationMin >= 60
      ? `${Math.floor(durationMin / 60)}h ${
          durationMin % 60 ? `${durationMin % 60}m` : ''
        }`.trim()
      : `${durationMin}m`
    : null;

  // ── Cleaner / rating ──────────────────────────────────────
  // The response already has `cleaner` as a full object on every row —
  // just read it. Fields are camelCase (firstName / lastName).
  const cleaner = item.cleaner;
  const hasCleaner = !!cleaner;
  const cleanerName = cleaner
    ? `${cleaner.firstName ?? ''} ${cleaner.lastName ?? ''}`.trim()
    : null;

  const rating =
    typeof (item as any).rating === 'number'
      ? ((item as any).rating as number)
      : undefined;

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.lg ?? 14,
            borderWidth: 1,
            borderColor: colors.border ?? colors.divider,
            padding: spacing.md,
          }}
        >
          {/* ── Row 1: broom bubble + name + status pill ── */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: `${accent}1A`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
                marginTop: 1,
              }}
            >
              <MaterialCommunityIcons name="broom" size={17} color={accent} />
            </View>

            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 15,
                  fontWeight: '700',
                  color: colors.textPrimary,
                }}
              >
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
                <Text
                  style={{
                    fontSize: 11,
                    color: colors.textMuted,
                    fontWeight: '500',
                  }}
                >
                  {formatDate(item.scheduledFor)}
                </Text>
                {!!durationLabel && (
                  <>
                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.textMuted,
                        marginHorizontal: 5,
                      }}
                    >
                      ·
                    </Text>
                    <Feather
                      name="clock"
                      size={11}
                      color={colors.textMuted}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.textMuted,
                        fontWeight: '500',
                      }}
                    >
                      {durationLabel}
                    </Text>
                  </>
                )}
              </View>
            </View>

            <Pill label={statusLabel} tone={statusMeta.tone} />
          </View>

          {/* ── Row 2: address ── */}
          {!!item.address && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                marginTop: spacing.sm,
              }}
            >
              <Feather
                name="map-pin"
                size={12}
                color={colors.textMuted}
                style={{ marginTop: 2, marginRight: 6 }}
              />
              <Text
                numberOfLines={2}
                style={{
                  flex: 1,
                  fontSize: 12,
                  lineHeight: 17,
                  color: colors.textSecondary,
                }}
              >
                {item.address}
              </Text>
            </View>
          )}

          {/* ── Row 3: scope chip ── */}
          {roomBits.length > 0 && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                alignSelf: 'flex-start',
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 6,
                backgroundColor: colors.surfaceMuted ?? `${colors.textMuted}12`,
                marginTop: spacing.sm,
                gap: 5,
              }}
            >
              <Feather name="grid" size={11} color={colors.textMuted} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}
              >
                {roomBits.join(' · ')}
              </Text>
            </View>
          )}

          {/* ── Row 4: cleaner + rating ── */}
          {(hasCleaner || rating !== undefined) && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: spacing.sm,
              }}
            >
              {hasCleaner && cleaner ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flex: 1,
                    marginRight: spacing.sm,
                  }}
                >
                  <Avatar
                    name={cleanerName ?? ''}
                    uri={cleaner.avatar}
                    size="sm"
                  />
                  <View style={{ marginLeft: 8, flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 9,
                        letterSpacing: 0.5,
                        textTransform: 'uppercase',
                        color: colors.textMuted,
                        fontWeight: '600',
                      }}
                    >
                      {t('booking.fields.cleaner', { defaultValue: 'Cleaner' })}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: colors.textSecondary,
                        marginTop: 1,
                      }}
                    >
                      {cleanerName}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={{ flex: 1 }} />
              )}

              {rating !== undefined && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 6,
                    backgroundColor: '#FFF7E0',
                  }}
                >
                  <Ionicons name="star" size={11} color="#FFB800" />
                  <Text
                    style={{
                      marginLeft: 3,
                      fontSize: 11,
                      fontWeight: '700',
                      color: '#B45309',
                    }}
                  >
                    {rating.toFixed(1)}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* ── Row 5a: discount chip ── */}
          {hasDiscount && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                alignSelf: 'flex-start',
                marginTop: spacing.sm,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 6,
                backgroundColor: '#10B98114',
                borderWidth: 1,
                borderColor: '#10B98133',
                gap: 6,
              }}
            >
              <Feather name="tag" size={11} color="#10B981" />
              <Text
                style={{ fontSize: 11, fontWeight: '600', color: '#10B981' }}
              >
                {t('history.saved', { defaultValue: 'Saved' })}{' '}
                {formatCurrency(originalAmount - paidAmount, currency)}
              </Text>
            </View>
          )}

          {/* ── Row 5b: tip chip (NEW) ── */}
          {hasTip && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                alignSelf: 'flex-start',
                marginTop: spacing.sm,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 6,
                backgroundColor: '#F59E0B14',
                borderWidth: 1,
                borderColor: '#F59E0B33',
                gap: 6,
              }}
            >
              <MaterialCommunityIcons
                name="hand-coin"
                size={11}
                color="#D97706"
              />
              <Text
                style={{ fontSize: 11, fontWeight: '600', color: '#D97706' }}
              >
                {t('history.tip_label', { defaultValue: 'Tip' })}{' '}
                {formatCurrency(tipAmount, currency)}
                {Number.isFinite(tipPercent) && tipPercent > 0
                  ? ` (${tipPercent}%)`
                  : ''}
              </Text>
            </View>
          )}

          {/* ── Row 6: footer ── */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: spacing.sm,
              paddingTop: spacing.sm,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons
                name="receipt"
                size={12}
                color={colors.textMuted}
                style={{ marginRight: 5 }}
              />
              <Text
                style={{
                  fontSize: 11,
                  color: colors.textSecondary,
                  fontWeight: '500',
                }}
              >
                {t('history.paid', { defaultValue: 'Paid' })}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              {hasDiscount && (
                <Text
                  style={{
                    fontSize: 11,
                    color: colors.textMuted,
                    textDecorationLine: 'line-through',
                  }}
                >
                  {formatCurrency(originalAmount, currency)}
                </Text>
              )}
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '700',
                  color: colors.primary,
                }}
              >
                {formatCurrency(paidAmount, currency)}
              </Text>
              <Feather
                name="chevron-right"
                size={15}
                color={colors.textMuted}
                style={{ marginLeft: 2 }}
              />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default HistoryCard;