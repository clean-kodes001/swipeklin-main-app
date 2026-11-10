// src/components/Booking/BookingCard.tsx
import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, View, Animated, Easing } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Card, Pill } from '../../ui';
import { formatDateTime, formatCurrency, safeCurrencyCode } from '../../lib/format';
import { getCleanStatusMeta } from '../../domain/constants/statuses';
import type { Booking } from '../../domain/models/booking';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

interface Props {
  booking: Booking;
  /** Optional custom handler — when omitted, navigates to HistoryDetails. */
  onPress?: () => void;
  index?: number;
}

const BookingCard: React.FC<Props> = ({ booking, onPress, index = 0 }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const navigation = useNavigation<Nav>();

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;


  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        delay: Math.min(index, 8) * 35,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 260,
        delay: Math.min(index, 8) * 35,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, opacity, translateY]);

  const rawStatus = Number((booking as any).rawStatus ?? 0);
  const statusMeta = getCleanStatusMeta(rawStatus);
  const statusLabel = t(statusMeta.labelKey, {
    defaultValue: statusMeta.labelDefault,
  });

  const isSoon =
    Number.isFinite(new Date(booking.scheduledFor).getTime()) &&
    new Date(booking.scheduledFor).getTime() - Date.now() < 24 * 60 * 60 * 1000 &&
    new Date(booking.scheduledFor).getTime() > Date.now() &&
    (rawStatus === 0 || rawStatus === 1);

  const roomBits: string[] = [];
  if (booking.rooms) {
    const r = booking.rooms as any;
    if (r.bedrooms) roomBits.push(`${r.bedrooms} bed`);
    if (r.washrooms) roomBits.push(`${r.washrooms} bath`);
    if (r.kitchens) roomBits.push(`${r.kitchens} kitchen`);
    if (r.livingRooms) roomBits.push(`${r.livingRooms} living`);
    if (r.diningRooms) roomBits.push(`${r.diningRooms} dining`);
    if (r.officeRooms) roomBits.push(`${r.officeRooms} office`);
  }

  const timeline = [
    {
      icon: 'calendar' as const,
      label: t('booking.fields.scheduled', { defaultValue: 'Scheduled' }),
      value: formatDateTime(booking.scheduledFor),
    },
    {
      icon: 'map-pin' as const,
      label: t('booking.fields.address', { defaultValue: 'Address' }),
      value: booking.address,
    },
    ...(roomBits.length
      ? [
          {
            icon: 'grid' as const,
            label: t('booking.fields.scope', { defaultValue: 'Scope' }),
            value: roomBits.join(' · '),
          },
        ]
      : []),
    ...((booking as any).cleaner?.firstName
      ? [
          {
            icon: 'user' as const,
            label: t('booking.fields.cleaner', { defaultValue: 'Cleaner' }),
            value: `${(booking as any).cleaner.firstName} ${
              (booking as any).cleaner.lastName ?? ''
            }`.trim(),
          },
        ]
      : []),
  ];

  const handlePress = (dataBook) => {
   
    // Pass the ENTIRE booking object so HistoryDetails (and any other
    // consumer) has every field available — including `raw`, `cleaner`,
    // `clean_cleaners`, images, etc.
    navigation.navigate('BookingDetails' as any, {
      booking: dataBook,          // primary key
    
    });
  };

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      <TouchableOpacity activeOpacity={0.85} onPress={()=>handlePress(booking)}>
        <Card style={{ padding: spacing.md }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: spacing.md,
            }}
          >
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 4,
                }}
              >
                <MaterialCommunityIcons
                  name="broom"
                  size={16}
                  color={colors.primary}
                  style={{ marginRight: 6 }}
                />
                <Text variant="title" numberOfLines={1} style={{ flex: 1 }}>
                  {booking.cleanType.name}
                </Text>
              </View>

              {isSoon && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    alignSelf: 'flex-start',
                    backgroundColor: `${colors.primary}14`,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 6,
                    marginTop: 2,
                  }}
                >
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: colors.primary,
                      marginRight: 5,
                    }}
                  />
                  <Text
                    variant="caption"
                    color="primary"
                    style={{ fontSize: 11, fontWeight: '600' }}
                  >
                    {t('booking.soon', { defaultValue: 'Soon' })}
                  </Text>
                </View>
              )}
            </View>

            <Pill label={statusLabel} tone={statusMeta.tone} />
          </View>

          <View style={{ position: 'relative' }}>
            {timeline.map((row, i) => {
              const isLast = i === timeline.length - 1;
              return (
                <View
                  key={`${row.label}-${i}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    minHeight: isLast ? 20 : 32,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      alignItems: 'center',
                      paddingTop: 3,
                    }}
                  >
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor:
                          i === 0 ? colors.primary : colors.border,
                      }}
                    />
                    {!isLast && (
                      <View
                        style={{
                          width: 1.5,
                          flex: 1,
                          backgroundColor: colors.divider ?? colors.border,
                          marginTop: 2,
                          marginBottom: 2,
                        }}
                      />
                    )}
                  </View>

                  <View style={{ flex: 1, paddingLeft: spacing.sm }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginBottom: 2,
                      }}
                    >
                      <Feather
                        name={row.icon}
                        size={11}
                        color={colors.textMuted}
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        variant="caption"
                        color="textMuted"
                        style={{
                          fontSize: 11,
                          textTransform: 'uppercase',
                          letterSpacing: 0.5,
                        }}
                      >
                        {row.label}
                      </Text>
                    </View>
                    <Text
                      variant="bodySmall"
                      color="textSecondary"
                      numberOfLines={2}
                      style={{ lineHeight: 18 }}
                    >
                      {row.value}
                    </Text>
                    {!isLast && <View style={{ height: 8 }} />}
                  </View>
                </View>
              );
            })}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: spacing.md,
              paddingTop: spacing.md,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
            }}
          >
            <Text variant="bodySmall" color="textSecondary">
              {t('booking.fields.price')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text variant="title" color="primary">
                {formatCurrency(
                  booking.totalAmount,
                  safeCurrencyCode(booking.currency, 'CAD'),
                )}
              </Text>
              <Feather
                name="chevron-right"
                size={18}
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

export default BookingCard;