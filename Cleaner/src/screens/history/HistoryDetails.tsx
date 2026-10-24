// src/screens/history/HistoryDetails.tsx
import React, { useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Pill, Divider, Button } from '@ui';
import { useAppTranslation } from '../../i18n';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { calcTime } from '../../lib/timeformatter';
import { getCleanerAmountEarned } from '../../lib/cleanerEarnings';
import {
  CLEANER_STATUS_LABEL,
  CLEANER_STATUS_TONE,
} from '../../lib/cleanerStatus';
import type { MainStackParamList } from '../../navigation/types';
import type { HistoryRow } from '../../domain/models/history';
import type { CleanAmend } from '../../domain/models/clean';

type Nav = NativeStackNavigationProp<MainStackParamList, 'HistoryDetails'>;
type Route = RouteProp<MainStackParamList, 'HistoryDetails'>;

// ── Small primitives ────────────────────────────────────────────────
const StatTile: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  color?: string;
}> = ({ icon, label, value, color }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const tone = color ?? colors.primary;
  return (
    <View
      style={{
        flex: 1,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.sm,
        backgroundColor: colors.surfaceMuted,
        borderRadius: 10,
        gap: 4,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Feather name={icon} size={11} color={tone} />
        <Text
          variant="caption"
          color="textMuted"
          numberOfLines={1}
          style={{ fontSize: 10, flex: 1 }}
        >
          {label}
        </Text>
      </View>
      <Text
        variant="bodySmall"
        numberOfLines={1}
        style={{ fontWeight: '700', fontSize: 14, color: tone }}
      >
        {value}
      </Text>
    </View>
  );
};

const RoomChip: React.FC<{ icon: keyof typeof Feather.glyphMap; label: string; count: number }> = ({
  icon,
  label,
  count,
}) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const active = count > 0;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: spacing.sm,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: active ? `${colors.primary}10` : colors.surfaceMuted,
        opacity: active ? 1 : 0.55,
      }}
    >
      <Feather name={icon} size={12} color={active ? colors.primary : colors.textMuted} />
      <Text
        variant="caption"
        style={{
          fontSize: 11,
          color: active ? colors.primary : colors.textMuted,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
      <View
        style={{
          minWidth: 18,
          paddingHorizontal: 5,
          paddingVertical: 1,
          borderRadius: 6,
          backgroundColor: active ? colors.primary : colors.border,
          alignItems: 'center',
        }}
      >
        <Text
          variant="caption"
          style={{
            fontSize: 10,
            fontWeight: '700',
            color: active ? '#FFF' : colors.textMuted,
          }}
        >
          {count}
        </Text>
      </View>
    </View>
  );
};

// ── Main screen ─────────────────────────────────────────────────────
export default function HistoryDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const row = route.params.data as HistoryRow;
  const clean = row.clean;

  const [amendmentsExpanded, setAmendmentsExpanded] = useState(false);
  const [showAllImages, setShowAllImages] = useState(false);

  const amendments: CleanAmend[] = useMemo(
    () => clean.clean_amends ?? (clean.clean_amend ? [clean.clean_amend] : []),
    [clean.clean_amends, clean.clean_amend],
  );
  const acceptedAmend = amendments.find((a) => a.status === 1);
  const effective = acceptedAmend ?? clean;

  const amountEarned = getCleanerAmountEarned(row.status, clean.amount_earned ?? 0);
  const currency = clean.country?.currency ?? 'CAD';
  const tip = row.tip_amount ?? 0;
  const isCompleted = [7, 10].includes(row.status);
  const isCancelled = [2, 5, 6, 8, 9, 12].includes(row.status);

  const imageList = clean.images_link ?? [];
  const visibleImages = showAllImages ? imageList : imageList.slice(0, 6);

  const cancellationStage = (() => {
    const st = row.status_time;
    if (!st || !isCancelled) return null;
    if (st.t4) return t('history.stageDuring', { defaultValue: 'During cleaning' });
    if (st.t3) return t('history.stageAfterArrival', { defaultValue: 'After arrival' });
    if (st.t1) return t('history.stageAfterMatch', { defaultValue: 'After matching' });
    return null;
  })();

  const cancellationTime = (() => {
    const st = row.status_time;
    if (!st?.t4 || !isCancelled) return null;
    const end = st.t5 ? new Date(st.t5) : new Date(clean.updated_at ?? clean.created_at);
    const start = new Date(st.t4);
    const seconds = Math.max(0, (end.getTime() - start.getTime()) / 1000);
    return calcTime(seconds);
  })();

  const durationLabel = (() => {
    const st = row.status_time;
    if (st?.t4 && st?.t7) {
      const seconds = (new Date(st.t7).getTime() - new Date(st.t4).getTime()) / 1000;
      return calcTime(seconds);
    }
    if (effective.duration) return calcTime(effective.duration);
    return '—';
  })();

  const review = clean.review ?? row.review;
  const reviewRating = review?.rating ?? 0;

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('history.details', { defaultValue: 'Job details' })}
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
        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Hero ─────────────────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: `${colors.primary}14`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialCommunityIcons name="broom" size={26} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="h3" numberOfLines={1} style={{ fontSize: 17 }}>
                {clean.clean_type?.name ?? 'Cleaning'}
              </Text>
              <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
                #{clean.id.slice(0, 8).toUpperCase()} · {formatDateTime(clean.created_at)}
              </Text>
            </View>
            <Pill
              label={CLEANER_STATUS_LABEL[row.status]}
              tone={CLEANER_STATUS_TONE[row.status]}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <StatTile
              icon="clock"
              label={t('history.duration', { defaultValue: 'Duration' })}
              value={durationLabel}
            />
            <StatTile
              icon="map-pin"
              label={t('history.type', { defaultValue: 'Type' })}
              value={clean.clean_type?.name ?? '—'}
            />
          </View>
        </Card>

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Earnings ─────────────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        <Card>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontWeight: '700',
              fontSize: 11,
              marginBottom: spacing.xs,
            }}
          >
            {t('history.earnings', { defaultValue: 'You earned' })}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
            <Text
              variant="display"
              color="primary"
              style={{ fontSize: 34, lineHeight: 40, fontWeight: '700' }}
            >
              {formatCurrency(amountEarned, currency)}
            </Text>
            {tip > 0 && (
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 8,
                  backgroundColor: `${colors.success}18`,
                  marginBottom: 4,
                }}
              >
                <Text
                  variant="caption"
                  style={{ color: colors.success, fontWeight: '700', fontSize: 12 }}
                >
                  + {formatCurrency(tip, currency)} {t('history.tip', { defaultValue: 'tip' })}
                </Text>
              </View>
            )}
          </View>

          <Divider style={{ marginVertical: spacing.md }} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text variant="bodySmall" color="textSecondary">
              {t('history.price', { defaultValue: 'Job price' })}
            </Text>
            <Text variant="bodySmall" style={{ fontWeight: '600' }}>
              {formatCurrency(
                clean.original_cleaner_amount ?? effective.cleaner_amount ?? 0,
                currency,
              )}
            </Text>
          </View>

          {acceptedAmend && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="bodySmall" color="textSecondary">
                {t('history.amendedPrice', { defaultValue: 'Amended price' })}
              </Text>
              <Text variant="bodySmall" color="primary" style={{ fontWeight: '600' }}>
                {formatCurrency(acceptedAmend.potential_cleaner_amount ?? 0, currency)}
              </Text>
            </View>
          )}
        </Card>

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Location ─────────────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        <Card>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: spacing.md,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: `${colors.primary}14`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather name="map-pin" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="textMuted" style={{ fontSize: 11 }}>
                {t('history.address', { defaultValue: 'Address' })}
              </Text>
              <Text
                variant="bodySmall"
                style={{ lineHeight: 20, fontWeight: '600', marginTop: 2 }}
              >
                {clean.location}
              </Text>
            </View>
          </View>
        </Card>

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Scope ────────────────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        <Card>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontWeight: '700',
              fontSize: 11,
              marginBottom: spacing.sm,
            }}
          >
            {t('history.scope', { defaultValue: 'Scope' })}
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <RoomChip icon="briefcase" label={t('history.bedrooms', { defaultValue: 'Bed' })} count={effective.bedrooms} />
            <RoomChip icon="droplet" label={t('history.washrooms', { defaultValue: 'Bath' })} count={effective.washrooms} />
            <RoomChip icon="coffee" label={t('history.kitchens', { defaultValue: 'Kitchen' })} count={effective.kitchens} />
            <RoomChip icon="tv" label={t('history.livingRooms', { defaultValue: 'Living' })} count={effective.livingrooms} />
            <RoomChip icon="users" label={t('history.diningRooms', { defaultValue: 'Dining' })} count={effective.dinningrooms} />
            <RoomChip icon="square" label={t('history.otherRooms', { defaultValue: 'Other' })} count={effective.otherrooms} />
          </View>

          {effective.extras && (
            <>
              <Divider style={{ marginVertical: spacing.md }} />
              <Text
                variant="caption"
                color="textMuted"
                style={{
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  fontWeight: '700',
                  fontSize: 11,
                  marginBottom: spacing.sm,
                }}
              >
                {t('history.extras', { defaultValue: 'Extras' })}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                <RoomChip icon="thermometer" label={t('history.fridge', { defaultValue: 'Fridge' })} count={effective.extras.refridgerator} />
                <RoomChip icon="zap" label={t('history.stove', { defaultValue: 'Stove' })} count={effective.extras.stove} />
                <RoomChip icon="droplet" label={t('history.dishwasher', { defaultValue: 'Dishwasher' })} count={effective.extras.dish_washer} />
                <RoomChip icon="circle" label={t('history.microwave', { defaultValue: 'Microwave' })} count={effective.extras.microwave} />
              </View>
            </>
          )}
        </Card>

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Notes ────────────────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        {effective.notes ? (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.xs }}>
              <Feather name="file-text" size={13} color={colors.textMuted} />
              <Text
                variant="caption"
                color="textMuted"
                style={{
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  fontWeight: '700',
                  fontSize: 11,
                }}
              >
                {t('history.notes', { defaultValue: 'Customer notes' })}
              </Text>
            </View>
            <Text variant="body" color="textSecondary" style={{ lineHeight: 22 }}>
              {effective.notes}
            </Text>
          </Card>
        ) : null}

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Property images ──────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        {imageList.length > 0 && (
          <Card>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: spacing.sm,
              }}
            >
              <Text
                variant="caption"
                color="textMuted"
                style={{
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  fontWeight: '700',
                  fontSize: 11,
                }}
              >
                {t('history.images', { defaultValue: 'Property images' })}
              </Text>
              <Text variant="caption" color="textMuted" style={{ fontSize: 11 }}>
                {imageList.length}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {visibleImages.map((uri, i) => (
                <TouchableOpacity
                  key={uri + i}
                  onPress={() =>
                    navigation.navigate('ViewImages', {
                      images: imageList.map((u) => ({ uri: u })),
                      startIndex: i,
                    })
                  }
                  activeOpacity={0.85}
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: radius.sm,
                    overflow: 'hidden',
                    backgroundColor: colors.surfaceMuted,
                  }}
                >
                  <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
                </TouchableOpacity>
              ))}
            </View>
            {imageList.length > 6 && (
              <TouchableOpacity
                onPress={() => setShowAllImages((v) => !v)}
                style={{ marginTop: spacing.sm, alignSelf: 'flex-start' }}
              >
                <Text
                  variant="bodySmall"
                  color="primary"
                  style={{ fontWeight: '600' }}
                >
                  {showAllImages
                    ? t('common.showLess', { defaultValue: 'Show less' })
                    : `${t('common.showAll', { defaultValue: 'Show all' })} (${imageList.length})`}
                </Text>
              </TouchableOpacity>
            )}
          </Card>
        )}

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Customer review ──────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        {review && isCompleted && (
          <Card>
            <Text
              variant="caption"
              color="textMuted"
              style={{
                textTransform: 'uppercase',
                letterSpacing: 0.6,
                fontWeight: '700',
                fontSize: 11,
                marginBottom: spacing.sm,
              }}
            >
              {t('history.review', { defaultValue: 'Customer review' })}
            </Text>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                marginBottom: spacing.sm,
              }}
            >
              {[1, 2, 3, 4, 5].map((i) => (
                <Ionicons
                  key={i}
                  name="star"
                  size={20}
                  color={i <= reviewRating ? '#F8C22E' : colors.border}
                />
              ))}
              <Text
                variant="h3"
                style={{ marginLeft: spacing.sm, fontSize: 20 }}
              >
                {reviewRating.toFixed(1)}
              </Text>
            </View>

            {review.comments ? (
              <Text
                variant="body"
                color="textSecondary"
                style={{ lineHeight: 22, fontStyle: 'italic' }}
              >
                “{review.comments}”
              </Text>
            ) : null}

            {review.created_at && (
              <Text
                variant="caption"
                color="textMuted"
                style={{ marginTop: spacing.sm, fontSize: 11 }}
              >
                {formatDateTime(review.created_at)}
              </Text>
            )}
          </Card>
        )}

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Cancellation ─────────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        {isCancelled && cancellationStage && (
          <Card
            style={{
              borderWidth: 1,
              borderColor: `${colors.danger}33`,
              backgroundColor: `${colors.danger}08`,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm }}>
              <Feather name="x-circle" size={14} color={colors.danger} />
              <Text
                variant="caption"
                style={{
                  color: colors.danger,
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  fontWeight: '700',
                  fontSize: 11,
                }}
              >
                {t('history.cancellation', { defaultValue: 'Cancellation' })}
              </Text>
            </View>

            <View style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="bodySmall" color="textSecondary">
                  {t('history.cancelledBy', { defaultValue: 'Cancelled by' })}
                </Text>
                <Text variant="bodySmall" style={{ fontWeight: '600' }}>
                  {clean.cancelled_by === 'user'
                    ? t('history.byCustomer', { defaultValue: 'Customer' })
                    : clean.cancelled_by === 'cleaner'
                    ? t('history.byYou', { defaultValue: 'You' })
                    : '—'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="bodySmall" color="textSecondary">
                  {t('history.stage', { defaultValue: 'Stage' })}
                </Text>
                <Text variant="bodySmall" style={{ fontWeight: '600' }}>
                  {cancellationStage}
                </Text>
              </View>
              {cancellationTime && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text variant="bodySmall" color="textSecondary">
                    {t('history.timeSpent', { defaultValue: 'Time spent' })}
                  </Text>
                  <Text variant="bodySmall" style={{ fontWeight: '600' }}>
                    {cancellationTime}
                  </Text>
                </View>
              )}
            </View>
          </Card>
        )}

        {/* ════════════════════════════════════════════════════════ */}
        {/* ── Amendments ───────────────────────────────────────── */}
        {/* ════════════════════════════════════════════════════════ */}
        {amendments.length > 0 && (
          <Card>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setAmendmentsExpanded((v) => !v)}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="edit-3" size={14} color={colors.textMuted} />
                <Text variant="title" style={{ fontSize: 14 }}>
                  {t('history.amendments', { defaultValue: 'Amendments' })}
                </Text>
                <View
                  style={{
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                    borderRadius: 6,
                    backgroundColor: `${colors.primary}18`,
                  }}
                >
                  <Text
                    variant="caption"
                    style={{ fontSize: 10, fontWeight: '700', color: colors.primary }}
                  >
                    {amendments.length}
                  </Text>
                </View>
              </View>
              <Feather
                name={amendmentsExpanded ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {amendmentsExpanded && (
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                {amendments.map((a, i) => {
                  const statusLabel =
                    a.status === 1
                      ? t('history.amendAccepted', { defaultValue: 'Accepted' })
                      : a.status === 2
                      ? t('history.amendDeclined', { defaultValue: 'Declined' })
                      : t('history.amendPending', { defaultValue: 'Pending' });
                  const statusColor =
                    a.status === 1
                      ? colors.success
                      : a.status === 2
                      ? colors.danger
                      : colors.warning;

                  return (
                    <View
                      key={a.id}
                      style={{
                        borderLeftWidth: 3,
                        borderLeftColor: statusColor,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceMuted,
                        paddingVertical: spacing.sm,
                        paddingHorizontal: spacing.md,
                        gap: spacing.xs,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <Text variant="bodySmall" style={{ fontWeight: '700' }}>
                          #{i + 1}
                        </Text>
                        <View
                          style={{
                            paddingHorizontal: 6,
                            paddingVertical: 1,
                            borderRadius: 4,
                            backgroundColor: `${statusColor}18`,
                          }}
                        >
                          <Text
                            variant="caption"
                            style={{
                              color: statusColor,
                              fontWeight: '700',
                              fontSize: 10,
                            }}
                          >
                            {statusLabel}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', gap: spacing.md }}>
                        <Text variant="caption" color="textMuted" style={{ fontSize: 11 }}>
                          {t('history.duration', { defaultValue: 'Duration' })}:{' '}
                          <Text style={{ fontWeight: '600', color: colors.textPrimary }}>
                            {calcTime(a.duration)}
                          </Text>
                        </Text>
                        <Text variant="caption" color="textMuted" style={{ fontSize: 11 }}>
                          {t('history.price', { defaultValue: 'Price' })}:{' '}
                          <Text style={{ fontWeight: '600', color: colors.textPrimary }}>
                            {formatCurrency(a.potential_cleaner_amount ?? 0, currency)}
                          </Text>
                        </Text>
                      </View>

                      {a.ammendment_comment && (
                        <Text
                          variant="caption"
                          color="textSecondary"
                          style={{ lineHeight: 16, fontSize: 12 }}
                        >
                          “{a.ammendment_comment}”
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}