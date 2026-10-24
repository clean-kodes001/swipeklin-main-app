// src/components/History/HistoryCard.tsx
import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, View, Animated, Easing } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Card, Pill, Avatar } from '../../ui';
import { formatDate, formatCurrency } from '../../lib/format';
import {
  CLEAN_STATUS_LABEL,
  CLEAN_STATUS_TONE,
} from '../../domain/constants/statuses';
import type { Booking } from '../../domain/models/booking';

interface Props {
  item: Booking;
  onPress?: () => void;
  /** Delay before the intro animation starts (ms). Use index * 60 for stagger. */
  index?: number;
}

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

  const hasCleaner = !!item.cleaner;
  const hasRating = typeof (item as any).rating === 'number';
  const rating = (item as any).rating as number | undefined;

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <Card style={{ padding: spacing.md }}>
          {/* ── Header: type + status ─────────────────────── */}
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
                  {formatDate(item.scheduledFor)}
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

          {/* ── Meta row: cleaner + rating ────────────────── */}
          {(hasCleaner || hasRating) && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: spacing.sm,
                marginBottom: spacing.sm,
              }}
            >
              {hasCleaner && item.cleaner ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flex: 1,
                    marginRight: spacing.sm,
                  }}
                >
                  <Avatar
                    name={`${item.cleaner.firstName} ${item.cleaner.lastName}`}
                    uri={item.cleaner.avatar}
                    size="sm"
                  />
                  <Text
                    variant="caption"
                    color="textSecondary"
                    numberOfLines={1}
                    style={{ marginLeft: 6, flex: 1 }}
                  >
                    {item.cleaner.firstName} {item.cleaner.lastName}
                  </Text>
                </View>
              ) : (
                <View style={{ flex: 1 }} />
              )}

              {hasRating && rating !== undefined && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: radius.sm ?? 6,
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
                    }}
                  >
                    {rating.toFixed(1)}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* ── Footer: price + chevron ───────────────────── */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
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
              <Text variant="caption" color="textSecondary">
                {t('booking.fields.price')}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text variant="title" color="primary">
                {formatCurrency(item.totalAmount, item.currency)}
              </Text>
              <Feather
                name="chevron-right"
                size={16}
                color={colors.textMuted}
                style={{ marginLeft: 4 }}
              />
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default HistoryCard;