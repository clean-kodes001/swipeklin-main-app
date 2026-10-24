// src/screens/history/HistoryItem.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Card, Pill, Divider } from '@ui';
import { useAppTranslation } from '../../i18n';
import { formatCurrency, formatDateTime } from '../../lib/format';
import {
  CLEANER_STATUS_LABEL,
  CLEANER_STATUS_TONE,
} from '../../lib/cleanerStatus';
import { getCleanerAmountEarned } from '../../lib/cleanerEarnings';
import type { HistoryRow } from '../../domain/models/history';

interface Props {
  item: HistoryRow;
  onPress?: () => void;
  /** Optional index for staggered entrance (not yet animated) */
  index?: number;
}

/**
 * One history row.
 *
 * - Reads `item.status` (Cleaner assignment status) — NOT the parent Clean status.
 * - `getCleanerAmountEarned(...)` returns 0 for cancelled/reassigned rows
 *   so a cancelled job never shows a positive "Earned" figure.
 * - Rating chip appears only if the customer left a review.
 * - `+ tip` chip appears only when there's a `tip_amount`.
 */
export default function HistoryItem({ item, onPress }: Props) {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const clean = item.clean;
  const currency = clean.country?.currency ?? 'CAD';
  const status = item.status;
  const label = CLEANER_STATUS_LABEL[status];
  const tone = CLEANER_STATUS_TONE[status];

  const earned = getCleanerAmountEarned(status, clean.amount_earned ?? 0);
  const tip = item.tip_amount ?? 0;
  const rating = clean.review?.rating ?? item.review?.rating;

  const roomBits: string[] = [];
  if (clean.bedrooms) roomBits.push(`${clean.bedrooms} bd`);
  if (clean.washrooms) roomBits.push(`${clean.washrooms} ba`);
  if (clean.kitchens) roomBits.push(`${clean.kitchens} kit`);

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} disabled={!onPress}>
      <Card style={{ padding: spacing.md }}>
        {/* ── Header: type + status ─────────────────────────── */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: spacing.sm,
          }}
        >
          <View style={{ flex: 1, marginRight: spacing.sm }}>
            <Text variant="title" numberOfLines={1}>
              {clean.clean_type?.name ?? t('history.cleaning', { defaultValue: 'Cleaning' })}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 3,
                gap: 4,
              }}
            >
              <Feather name="calendar" size={11} color={colors.textMuted} />
              <Text variant="caption" color="textMuted">
                {formatDateTime(clean.created_at)}
              </Text>
            </View>
          </View>
          <Pill label={label} tone={tone} />
        </View>

        {/* ── Address ─────────────────────────────────────── */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            marginBottom: spacing.sm,
          }}
        >
          <Feather name="map-pin" size={12} color={colors.textMuted} />
          <Text
            variant="bodySmall"
            color="textSecondary"
            numberOfLines={1}
            style={{ flex: 1 }}
          >
            {clean.location}
          </Text>
        </View>

        {/* ── Scope + rating ────────────────────────────────── */}
        {(roomBits.length > 0 || rating != null) && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: spacing.sm,
            }}
          >
            {roomBits.length > 0 ? (
              <Text variant="caption" color="textMuted" numberOfLines={1}>
                {roomBits.join(' · ')}
              </Text>
            ) : (
              <View />
            )}
            {rating != null && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 10,
                  backgroundColor: '#FFF7E0',
                }}
              >
                <Ionicons name="star" size={11} color="#FFB800" />
                <Text
                  variant="caption"
                  style={{
                    marginLeft: 3,
                    color: '#B45309',
                    fontWeight: '600',
                    fontSize: 11,
                  }}
                >
                  {rating.toFixed(1)}
                </Text>
              </View>
            )}
          </View>
        )}

        <Divider />

        {/* ── Footer: earn + chevron ─────────────────────────── */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: spacing.sm,
          }}
        >
          <View>
            <Text variant="caption" color="textMuted">
              {t('history.earned', { defaultValue: 'Earned' })}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text variant="title" color="primary">
                {formatCurrency(earned, currency)}
              </Text>
              {tip > 0 && (
                <View
                  style={{
                    paddingHorizontal: 6,
                    paddingVertical: 1,
                    borderRadius: 6,
                    backgroundColor: `${colors.success}18`,
                  }}
                >
                  <Text
                    variant="caption"
                    style={{
                      color: colors.success,
                      fontWeight: '700',
                      fontSize: 10,
                    }}
                  >
                    + {formatCurrency(tip, currency)}{' '}
                    {t('history.tip', { defaultValue: 'tip' })}
                  </Text>
                </View>
              )}
            </View>
          </View>
          {onPress && (
            <Feather name="chevron-right" size={18} color={colors.textMuted} />
          )}
        </View>
      </Card>
    </TouchableOpacity>
  );
}