// src/components/ActiveClean/ActiveCleanScreen.tsx
import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  Pressable,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Screen, AppBar, Card, Divider, Pill } from '../../ui';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { mockActiveClean, mockCleaners } from '../../domain/mocks/mockActiveClean';
import {
  CLEAN_STATUS_LABEL,
  CLEAN_STATUS_TONE,
} from '../../domain/constants/statuses';
import type { MainStackParamList } from '../../navigation/types';
import type { CleanStatus } from '../../domain/models/clean';

import CleanerCard from './CleanerCard';
import TrackingMap from './TrackingMap';
import SearchStateCard from './SearchStateCard';
import AmendRequestSheet from './AmendRequestSheet';

// Enable LayoutAnimation on Android
if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Nav = NativeStackNavigationProp<MainStackParamList>;

const PROGRESS_STEPS: { key: CleanStatus | 'searching'; label: string; icon: any }[] = [
  { key: 'searching', label: 'Searching', icon: 'search' },
  { key: 'accepted', label: 'On the way', icon: 'navigation' },
  { key: 'arrived', label: 'Arrived', icon: 'map-pin' },
  { key: 'in_progress', label: 'Cleaning', icon: 'activity' },
  { key: 'completed', label: 'Done', icon: 'check' },
];

const statusRank: Record<string, number> = {
  searching: 0,
  pending: 0,
  accepted: 1,
  confirmed: 1,
  arrived: 2,
  in_progress: 3,
  completed: 4,
  cancelled: -1,
};

export default function ActiveCleanScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const [status, setStatus] = useState<CleanStatus>(mockActiveClean.status);
  const [showAmend, setShowAmend] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  const chevronRotate = useRef(new Animated.Value(0)).current;

  const cleaner = status !== 'searching' ? mockCleaners[0] : null;
  const showEta = ['accepted', 'arrived'].includes(status);
  const currentRank = statusRank[status] ?? 0;

  const toggleDetails = () => {
    LayoutAnimation.configureNext({
      duration: 220,
      create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
      update: { type: LayoutAnimation.Types.easeInEaseOut },
      delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    });
    Animated.timing(chevronRotate, {
      toValue: detailsExpanded ? 0 : 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    setDetailsExpanded((v) => !v);
  };

  const chevronStyle = {
    transform: [
      {
        rotate: chevronRotate.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '180deg'],
        }),
      },
    ],
  };

  const cancel = () =>
    Alert.alert(t('activeClean.cancel_clean'), t('booking.empty'), [
      { text: t('common.no'), style: 'cancel' },
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: () => {
          setStatus('cancelled');
          navigation.goBack();
        },
      },
    ]);

  const end = () =>
    Alert.alert(t('activeClean.end_clean'), '', [
      { text: t('common.no'), style: 'cancel' },
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: () => {
          setStatus('completed');
          navigation.replace('Rating', { cleanId: mockActiveClean.id });
        },
      },
    ]);

  const acceptMock = () => setStatus('accepted');

  // ── Hero card ─────────────────────────────────────────────
  const renderHero = () => {
    const statusLabel =
      CLEAN_STATUS_LABEL[status as keyof typeof CLEAN_STATUS_LABEL];
    const statusTone =
      CLEAN_STATUS_TONE[status as keyof typeof CLEAN_STATUS_TONE];

    return (
      <Card>
        <View style={{ gap: spacing.md }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                variant="caption"
                color="textMuted"
                style={{
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  fontSize: 10,
                }}
              >
                Active booking
              </Text>
              <Text variant="h2" style={{ fontSize: 22, marginTop: 2 }}>
                {statusLabel}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  marginTop: 4,
                }}
              >
                <Feather name="calendar" size={11} color={colors.textMuted} />
                <Text variant="caption" color="textMuted" style={{ fontSize: 11 }}>
                  {formatDateTime(mockActiveClean.scheduledFor)}
                </Text>
              </View>
            </View>
            <Pill label={statusLabel} tone={statusTone} />
          </View>

          {/* Progress timeline */}
          <View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {PROGRESS_STEPS.map((s, i) => {
                const rank = statusRank[s.key] ?? 0;
                const done = currentRank > rank;
                const active = currentRank === rank;
                return (
                  <React.Fragment key={s.key}>
                    <View
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 13,
                        backgroundColor: done
                          ? colors.primary
                          : active
                            ? `${colors.primary}22`
                            : colors.surfaceMuted ?? '#F3F4F6',
                        borderWidth: active ? 2 : 0,
                        borderColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Feather
                        name={done ? 'check' : s.icon}
                        size={12}
                        color={
                          done
                            ? '#FFFFFF'
                            : active
                              ? colors.primary
                              : colors.textMuted
                        }
                      />
                    </View>
                    {i < PROGRESS_STEPS.length - 1 && (
                      <View
                        style={{
                          flex: 1,
                          height: 2,
                          marginHorizontal: 4,
                          backgroundColor:
                            currentRank > rank
                              ? colors.primary
                              : colors.border,
                        }}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 6,
              }}
            >
              {PROGRESS_STEPS.map((s) => {
                const rank = statusRank[s.key] ?? 0;
                const active = currentRank === rank;
                return (
                  <Text
                    key={s.key}
                    variant="caption"
                    style={{
                      fontSize: 9,
                      color: active ? colors.primary : colors.textMuted,
                      fontWeight: active ? '700' : '400',
                      textAlign: 'center',
                      flex: 1,
                    }}
                    numberOfLines={1}
                  >
                    {s.label}
                  </Text>
                );
              })}
            </View>
          </View>
        </View>
      </Card>
    );
  };

  // ── Detail row ────────────────────────────────────────────
  const DetailRow: React.FC<{
    icon: any;
    label: string;
    value: string;
    isLast?: boolean;
  }> = ({ icon, label, value, isLast }) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: spacing.sm,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: colors.divider,
      }}
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          backgroundColor: `${colors.primary}0F`,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: spacing.sm,
        }}
      >
        <Feather name={icon} size={13} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="caption" color="textMuted" style={{ fontSize: 10 }}>
          {label}
        </Text>
        <Text
          variant="bodySmall"
          style={{ fontSize: 13, fontWeight: '600', marginTop: 1 }}
        >
          {value}
        </Text>
      </View>
    </View>
  );

  // ── Accordion booking details ─────────────────────────────
  const renderBookingDetails = () => (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <Pressable
        onPress={toggleDetails}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: spacing.md,
          gap: spacing.sm,
        }}
      >
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: `${colors.primary}0F`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="file-text" size={15} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodySmall" style={{ fontWeight: '600', fontSize: 13 }}>
            Booking details
          </Text>
          <Text
            variant="caption"
            color="textMuted"
            numberOfLines={1}
            style={{ fontSize: 11, marginTop: 1 }}
          >
            {mockActiveClean.cleanType.name} · {mockActiveClean.rooms.bedrooms} bd ·{' '}
            {formatCurrency(mockActiveClean.totalAmount, mockActiveClean.currency)}
          </Text>
        </View>
        <Animated.View style={chevronStyle}>
          <Feather name="chevron-down" size={18} color={colors.textMuted} />
        </Animated.View>
      </Pressable>

      {detailsExpanded && (
        <View
          style={{
            paddingHorizontal: spacing.md,
            paddingBottom: spacing.sm,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
          }}
        >
          <DetailRow
            icon="map-pin"
            label={t('booking.fields.address')}
            value={mockActiveClean.address}
          />
          <DetailRow
            icon="home"
            label={t('booking.fields.cleaning_type')}
            value={mockActiveClean.cleanType.name}
          />
          <DetailRow
            icon="grid"
            label={t('booking.fields.rooms')}
            value={`${mockActiveClean.rooms.bedrooms} bd · ${mockActiveClean.rooms.washrooms} ba · ${mockActiveClean.rooms.kitchens} kit`}
          />
          <DetailRow
            icon="dollar-sign"
            label={t('booking.fields.price')}
            value={formatCurrency(
              mockActiveClean.totalAmount,
              mockActiveClean.currency,
            )}
            isLast
          />
        </View>
      )}
    </Card>
  );

  return (
    <Screen padded={false} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.md }}>
        <AppBar title={t('activeClean.title')} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.md,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {renderHero()}

        {showEta && (
          <TrackingMap
            latitude={mockActiveClean.latitude}
            longitude={mockActiveClean.longitude}
            etaMinutes={12}
            distanceKm={2.4}
          />
        )}

        {status === 'searching' && (
          <SearchStateCard
            onCancel={cancel}
            onContact={acceptMock}
            onTryAgain={() => setStatus('searching')}
          />
        )}

        {cleaner && (
          <CleanerCard
            cleaner={cleaner}
            onChat={() =>
              navigation.navigate('ChatRoom', { cleanId: mockActiveClean.id })
            }
          />
        )}

        {renderBookingDetails()}

        {/* ── Action buttons ──────────────────────────────── */}
        <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
          {status === 'in_progress' ? (
            <Button
              label={t('activeClean.end_clean')}
              onPress={end}
              size="md"
            />
          ) : (
            <Button
              label={t('activeClean.cancel_clean')}
              variant="outline"
              onPress={cancel}
              size="md"
            />
          )}
          {status === 'accepted' && (
            <Button
              label={t('activeClean.amend_request')}
              variant="ghost"
              size="sm"
              onPress={() => setShowAmend(true)}
            />
          )}
        </View>
      </ScrollView>

      <AmendRequestSheet
        visible={showAmend}
        onClose={() => setShowAmend(false)}
        originalAmount={mockActiveClean.totalAmount}
        amendedAmount={mockActiveClean.totalAmount + 25}
        cleanerName={cleaner ? `${cleaner.firstName} ${cleaner.lastName}` : '—'}
        note="We need to spend extra time on the kitchen."
        currency={mockActiveClean.currency}
        onAccept={() => setShowAmend(false)}
        onDecline={() => setShowAmend(false)}
      />
    </Screen>
  );
}