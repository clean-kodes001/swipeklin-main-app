// Customer/src/screens/BookingSuccessScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  ScrollView,
  View,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen, Text, Button } from '@ui';
import { useTheme } from '@theme';
import { MainStackParamList } from '../../navigation/types';
import { useAppTranslation } from '../../i18n';
import { formatMoney } from '../../lib/format';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'BookingSuccess'>;

const CHECK_GREEN_BG = '#D1F2DD';
const CHECK_GREEN_FG = '#1B5E34';

export default function BookingSuccessScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { t } = useAppTranslation();
  const insets = useSafeAreaInsets();

  const summary = route.params?.summary ?? {};

  /* ── Reduced-motion gate ── */
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => mounted && setReduceMotion(enabled))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => mounted && setReduceMotion(enabled),
    );
    return () => {
      mounted = false;
      // @ts-ignore – RN types include remove() on the event subscription
      sub?.remove?.();
    };
  }, []);

  /* ── Animation values ── */
  const iconStamp = useRef(new Animated.Value(0)).current; // 0 → 1
  const iconFloat = useRef(new Animated.Value(0)).current; // 0 → 1 → 0
  const iconGlow = useRef(new Animated.Value(0)).current; // 0 → 1
  const shimmer = useRef(new Animated.Value(0)).current; // 0 → 1

  const titleAnim = useRef(new Animated.Value(0)).current;
  const bodyAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;

  const rows = useMemoRows(summary);
  const rowAnims = useRef(rows.map(() => new Animated.Value(0))).current;

  const actionsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      [
        iconStamp,
        iconGlow,
        shimmer,
        titleAnim,
        bodyAnim,
        cardAnim,
        ...rowAnims,
        actionsAnim,
      ].forEach((v) => v.setValue(1));
      return;
    }

    // ── Entrance sequence (fast) ──
    const seq = Animated.sequence([
      // 1. Icon stamp — snappy
      Animated.spring(iconStamp, {
        toValue: 1,
        useNativeDriver: true,
        damping: 9,
        stiffness: 260,
        mass: 0.6,
      }),
      // 2. Glow + title + body — parallel, quick
      Animated.parallel([
        Animated.timing(iconGlow, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(titleAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(bodyAnim, {
          toValue: 1,
          duration: 200,
          delay: 40,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      // 3. Card
      Animated.timing(cardAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // 4. Rows stagger — tighter
      Animated.stagger(
        35,
        rowAnims.map((v) =>
          Animated.timing(v, {
            toValue: 1,
            duration: 180,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ),
      ),
      // 5. Buttons
      Animated.timing(actionsAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    seq.start();

    // ── Ongoing loops (faster float + shimmer) ──
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(iconFloat, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(iconFloat, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(200),
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    floatLoop.start();
    shimmerLoop.start();

    return () => {
      seq.stop();
      floatLoop.stop();
      shimmerLoop.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  /* ── Derived transforms ── */
  const iconStampScale = iconStamp.interpolate({
    inputRange: [0, 0.5, 0.8, 1],
    outputRange: [0.4, 1.15, 0.94, 1],
  });
  const iconFloatY = iconFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });
  const iconGlowScale = iconGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });
  const iconGlowOpacity = iconGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.55],
  });
  const shimmerX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-120, 120],
  });

  const titleTranslateY = titleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });
  const titleOpacity = titleAnim;

  const bodyTranslateY = bodyAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });
  const bodyOpacity = bodyAnim;

  const cardTranslateY = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });
  const cardOpacity = cardAnim;

  const actionsTranslateY = actionsAnim.interpolate({ 
    inputRange: [0, 1],
    outputRange: [20, 0],
  });
  const actionsOpacity = actionsAnim;

  /* ── Nav ── */
  const goBookings = () => {
    if (navigation.canGoBack()) navigation.goBack();
    navigation.navigate('Tabs', { screen: 'Schedule' } as any);
  };
  const goHome = () => {
    if (navigation.canGoBack()) navigation.goBack();
    navigation.navigate('Tabs', { screen: 'Home' } as any);
  };

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: (insets.top || 0) + (spacing.xxl ?? 48),
          paddingBottom: (insets.bottom || 0) + (spacing.xxl ?? 48),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ═══════════ HERO ═══════════ */}
        <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
          <Animated.View
            style={{
              width: 96,
              height: 96,
              marginBottom: spacing.lg,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: iconStampScale }, { translateY: iconFloatY }],
            }}
          >
            {/* Glow ring */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                width: 128,
                height: 128,
                borderRadius: 64,
                backgroundColor: CHECK_GREEN_BG,
                opacity: iconGlowOpacity,
                transform: [{ scale: iconGlowScale }],
              }}
            />

            {/* Check circle */}
            <View
              style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: CHECK_GREEN_BG,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {/* Shimmer sweep */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  width: 40,
                  backgroundColor: 'rgba(255,255,255,0.55)',
                  transform: [{ translateX: shimmerX }, { skewX: '-20deg' }],
                }}
              />
              <Feather name="check" size={44} color={CHECK_GREEN_FG} />
            </View>
          </Animated.View>

          <Animated.Text
            style={{
              fontSize: 24,
              lineHeight: 32,
              fontWeight: '800',
              color: colors.textPrimary,
              textAlign: 'center',
              letterSpacing: -0.4,
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
              alignSelf: 'stretch',
            }}
          >
            {t('bookingSuccess.title', {
              defaultValue: 'Your cleaning is scheduled',
            })}
          </Animated.Text>

          <Animated.Text
            style={{
              fontSize: 14,
              lineHeight: 21,
              color: colors.textSecondary,
              textAlign: 'center',
              marginTop: 10,
              paddingHorizontal: spacing.md,
              opacity: bodyOpacity,
              transform: [{ translateY: bodyTranslateY }],
              alignSelf: 'stretch',
            }}
          >
            {t('bookingSuccess.body', {
              defaultValue:
                'We’ve saved your schedule. You can view, edit, or cancel it any time from Bookings.',
            })}
          </Animated.Text>
        </View>

        {/* ═══════════ SUMMARY CARD ═══════════ */}
        <Animated.View
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.lg ?? 16,
            borderWidth: 1,
            borderColor: colors.divider,
            padding: spacing.lg,
            gap: spacing.md,
            opacity: cardOpacity,
            transform: [{ translateY: cardTranslateY }],
          }}
        >
          {rows.map((row, i) => (
            <Animated.View
              key={row.key}
              style={{
                opacity: rowAnims[i],
                transform: [
                  {
                    translateX: rowAnims[i].interpolate({
                      inputRange: [0, 1],
                      outputRange: [-12, 0],
                    }),
                  },
                ],
              }}
            >
              <Row
                label={t(row.labelKey, { defaultValue: row.labelDefault })}
                value={row.value}
                multiline={row.multiline}
              />
            </Animated.View>
          ))}
        </Animated.View>

        {/* ═══════════ ACTIONS ═══════════ */}
        <Animated.View
          style={{
            gap: spacing.sm,
            marginTop: spacing.xl,
            opacity: actionsOpacity,
            transform: [{ translateY: actionsTranslateY }],
          }}
        >
          <Button
            label={t('bookingSuccess.view_bookings', {
              defaultValue: 'View bookings',
            })}
            onPress={goBookings}
            size="lg"
          />
          <Button
            label={t('bookingSuccess.book_another', {
              defaultValue: 'Book another',
            })}
            onPress={goHome}
            variant="outline"
            size="lg"
          />
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}

/* ── Row ── */

const Row: React.FC<{ label: string; value: string; multiline?: boolean }> = ({
  label,
  value,
  multiline,
}) => {
  const { theme } = useTheme();
  const { colors } = theme;
  return (
    <View style={{ flexShrink: 1 }}>
      <Text
        style={{
          fontSize: 11,
          fontWeight: '600',
          color: colors.textMuted,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          marginBottom: 4,
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: 15,
          lineHeight: 21,
          fontWeight: '600',
          color: colors.textPrimary,
          flexShrink: 1,
        }}
        numberOfLines={multiline ? 3 : 2}
        ellipsizeMode="tail"
      >
        {value}
      </Text>
    </View>
  );
};

/* ── Helpers ── */

type SummaryRow = {
  key: string;
  labelKey: string;
  labelDefault: string;
  value: string;
  multiline?: boolean;
};

const useMemoRows = (summary: any): SummaryRow[] => {
  const rows: SummaryRow[] = [];
  if (summary?.cleanTypeName)
    rows.push({
      key: 'service',
      labelKey: 'bookingSuccess.service',
      labelDefault: 'Service',
      value: String(summary.cleanTypeName),
    });
  if (summary?.frequencyLabel)
    rows.push({
      key: 'frequency',
      labelKey: 'bookingSuccess.frequency',
      labelDefault: 'Frequency',
      value: String(summary.frequencyLabel),
    });
  if (summary?.when)
    rows.push({
      key: 'starts',
      labelKey: 'bookingSuccess.starts',
      labelDefault: 'Starts',
      value: String(summary.when),
    });
  if (summary?.location)
    rows.push({
      key: 'address',
      labelKey: 'bookingSuccess.address',
      labelDefault: 'Address',
      value: String(summary.location),
      multiline: true,
    });
  if (summary?.amount != null && summary.amount > 0)
    rows.push({
      key: 'price',
      labelKey: 'bookingSuccess.per_visit',
      labelDefault: 'Per visit (tax incl.)',
      value: formatMoney(Number(summary.amount), summary.currency ?? 'CAD'),
    });
  return rows;
};