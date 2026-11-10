// Customer/src/components/Payments/CardsScreen.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  Animated,
  Easing,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { LinearGradient } from 'expo-linear-gradient';

import { Text, Button, Screen, AppBar, EmptyState, Pill } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { Client } from '../../lib/api/client';
import { PAYMENTMETHODS_SET_DEFAULT } from '../../lib/api/endpoints';
import { getPaymentMethods } from '../../state/actions/payment/getPaymentMethods';
import { deletePaymentMethod } from '../../state/actions/payment/deletePaymentMethod';
import { useAddCard } from '../../lib/payments/useAddCard';
import { processError } from '../../lib/feedback/processError';
import { processSuccess } from '../../lib/feedback/processSuccess';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const BRAND_STYLE: Record<string, { icon: any; color: string; label: string }> = {
  visa: { icon: 'cc-visa', color: '#1A1F71', label: 'Visa' },
  mastercard: { icon: 'cc-mastercard', color: '#EB001B', label: 'Mastercard' },
  amex: { icon: 'cc-amex', color: '#006FCF', label: 'American Express' },
  discover: { icon: 'cc-discover', color: '#FF6000', label: 'Discover' },
};

const getBrandStyle = (brand?: string) => {
  const key = String(brand ?? '').toLowerCase();
  return (
    BRAND_STYLE[key] ?? {
      icon: 'credit-card',
      color: '#5B4BE6',
      label: brand ?? 'Card',
    }
  );
};

/* ───────────────────── Patterned card backdrop ───────────────────── */

const CardPattern: React.FC<{ color: string; intensity?: number }> = ({
  color,
  intensity = 0.07,
}) => {
  const stripes = Array.from({ length: 14 });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {stripes.map((_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            top: -40,
            left: i * 28 - 60,
            width: 12,
            height: '160%',
            backgroundColor: color,
            opacity: intensity,
            transform: [{ rotate: '32deg' }],
          }}
        />
      ))}
      <View
        style={{
          position: 'absolute',
          top: -40,
          right: -40,
          width: 160,
          height: 160,
          borderRadius: 80,
          backgroundColor: color,
          opacity: 0.10,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: -60,
          left: -30,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: color,
          opacity: 0.08,
        }}
      />
    </View>
  );
};

/* ───────────────────────── Flat shimmer block ───────────────────────── */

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
  borderRadius = 8,
  style,
  baseColor,
  highlightColor,
}) => {
  const translateX = useRef(new Animated.Value(-1)).current;
  const [w, setW] = useState(0);

  useEffect(() => {
    if (!w) return;
    translateX.setValue(-w);
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: w,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [w, translateX]);

  return (
    <View
      onLayout={e => setW(e.nativeEvent.layout.width)}
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: baseColor,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {w > 0 && (
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: w * 0.6,
            transform: [{ translateX }],
          }}
        >
          <LinearGradient
            colors={['transparent', highlightColor, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      )}
    </View>
  );
};

/* ───────────────────────── Skeleton ───────────────────────── */

const CardSkeleton: React.FC<{
  baseColor: string;
  highlightColor: string;
}> = ({ baseColor, highlightColor }) => (
  <View style={styles.skeletonShell}>
    <View style={styles.cardTopRow}>
      <ShimmerBlock
        width={40}
        height={40}
        borderRadius={10}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <ShimmerBlock
          width="70%"
          height={14}
          borderRadius={5}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
        <ShimmerBlock
          width="40%"
          height={11}
          borderRadius={4}
          style={{ marginTop: 8 }}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
      </View>
      <ShimmerBlock
        width={62}
        height={20}
        borderRadius={10}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>

    <View style={styles.cardDivider} />

    <View style={styles.cardBottomRow}>
      <ShimmerBlock
        width="48%"
        height={36}
        borderRadius={10}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
      <ShimmerBlock
        width="48%"
        height={36}
        borderRadius={10}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>
  </View>
);

const CardsSkeleton: React.FC<{ count?: number }> = ({ count = 2 }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const baseColor = `${colors.textMuted}1A`;
  const highlightColor = `${colors.textMuted}40`;

  return (
    <View
      style={{
        padding: spacing.lg,
        gap: spacing.md,
        paddingBottom: spacing.huge,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton
          key={i}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
      ))}
    </View>
  );
};

/* ───────────────────────────── Screen ───────────────────────────── */

export default function CardsScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const { paymentMethods, allPending } = useSelector(
    (s: RootState) => s.payment,
  );
  const { addCard, loading: adding } = useAddCard();

  const [busyId, setBusyId] = useState<string | null>(null);
  // Separate from `allPending`: true only while the user-initiated refresh
  // is in flight, so the pull-spinner doesn't stay stuck during the
  // initial load (which already shows the skeleton).
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    dispatch(getPaymentMethods());
  }, [dispatch]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // dispatch returns a promise; use .finally to clear the spinner
    Promise.resolve(dispatch(getPaymentMethods())).finally(() =>
      setRefreshing(false),
    );
  }, [dispatch]);

  // Manual refresh from the AppBar — works even in empty / skeleton state.
  const manualRefresh = useCallback(() => {
    if (refreshing) return;
    setRefreshing(true);
    Promise.resolve(dispatch(getPaymentMethods())).finally(() =>
      setRefreshing(false),
    );
  }, [dispatch, refreshing]);

  const cards: any[] =
    (paymentMethods as any)?.methods?.data ??
    (paymentMethods as any)?.methods ??
    [];

  const defaultPmId =
    (paymentMethods as any)?.customer?.invoice_settings?.default_payment_method;

  const handleSetDefault = async (id: string) => {
    setBusyId(id);
    try {
      await Client({
        method: 'POST',
        path: PAYMENTMETHODS_SET_DEFAULT,
        data: { payment_method_id: id },
        processError: false,
      });
      dispatch(getPaymentMethods());
    } catch (err) {
      processError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = (card: any) => {
    Alert.alert(
      t('payments.cards.remove'),
      `${getBrandStyle(card.card?.brand).label} •••• ${card.card?.last4} — ${t(
        'payments.cards.remove_confirm',
      )}`,
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.remove'),
          style: 'destructive',
          onPress: () => {
            setBusyId(card.id);
            dispatch(
              deletePaymentMethod({
                id: card.id,
                cb: () => {
                  setBusyId(null);
                  dispatch(getPaymentMethods());
                },
              }),
            );
          },
        },
      ],
    );
  };

  const handleAddCard = async () => {
    const before = cards.length;
    const res = await addCard();
    if (!res.success) return;

    dispatch(getPaymentMethods({ expectCount: before + 1 }));

    processSuccess(
      t('payments.cards.added', {
        defaultValue: 'Card added successfully',
      }),
    );
  };

  // Reusable refresh control so both ScrollView and (optionally) the
  // skeleton wrapper can trigger it.
  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colors.primary}
      colors={[colors.primary]}
      progressBackgroundColor={colors.surface}
    />
  );

  return (
    <Screen padded={false}>
      {/* AppBar with manual refresh button */}
      <View
        style={{
          paddingHorizontal: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1 }}>
          <AppBar
            title={t('payments.cards.title')}
            onBack={() => navigation.goBack()}
          />
        </View>
        <TouchableOpacity
          onPress={manualRefresh}
          disabled={refreshing}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{ padding: spacing.xs, opacity: refreshing ? 0.5 : 1 }}
        >
          <Feather name="refresh-cw" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {allPending && cards.length === 0 ? (
        <CardsSkeleton count={2} />
      ) : cards.length === 0 ? (
        // Empty state is also pull-to-refreshable so users can retry
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={refreshControl}
        >
          <View style={{ flex: 1 }}>
            <EmptyState icon="credit-card" title={t('payments.cards.empty')} />
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
        >
          {cards.map(card => {
            const brand = getBrandStyle(card.card?.brand);
            const busy = busyId === card.id;
            const isDefault = defaultPmId === card.id;
            return (
              <View
                key={card.id}
                style={[
                  styles.cardShell,
                  {
                    backgroundColor: colors.surface,
                    borderColor: `${brand.color}33`,
                  },
                ]}
              >
                <CardPattern color={brand.color} intensity={0.07} />

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: spacing.md,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: radius.md ?? 8,
                      backgroundColor: `${brand.color}14`,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: spacing.sm,
                    }}
                  >
                    <FontAwesome5
                      name={brand.icon}
                      size={20}
                      color={brand.color}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="title">
                      {brand.label} •••• {card.card?.last4 ?? '----'}
                    </Text>
                    <Text
                      variant="bodySmall"
                      color="textSecondary"
                      style={{ marginTop: 2 }}
                    >
                      {t('payments.cards.expires', {
                        month: String(card.card?.exp_month ?? 0).padStart(
                          2,
                          '0',
                        ),
                        year: String(card.card?.exp_year ?? '----'),
                      })}
                    </Text>
                  </View>
                  {isDefault && (
                    <Pill label={t('payments.cards.default')} tone="success" />
                  )}
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    gap: spacing.sm,
                    paddingTop: spacing.md,
                    borderTopWidth: 1,
                    borderTopColor: colors.divider,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Button
                      label={
                        busy
                          ? '…'
                          : isDefault
                          ? t('payments.cards.default')
                          : t('payments.cards.set_default')
                      }
                      variant="outline"
                      size="sm"
                      disabled={isDefault || busy}
                      onPress={() => handleSetDefault(card.id)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={t('payments.cards.remove')}
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onPress={() => handleRemove(card)}
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.lg,
          borderTopWidth: 1,
          borderTopColor: colors.divider,
          backgroundColor: colors.surface,
        }}
      >
        <Button
          label={
            adding
              ? t('common.please_wait', { defaultValue: 'Please wait…' })
              : t('payments.cards.add')
          }
          leftIcon={
            <Feather
              name="plus"
              size={18}
              color={colors.textOnPrimary ?? '#FFF'}
            />
          }
          size="lg"
          loading={adding}
          disabled={adding}
          onPress={handleAddCard}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardShell: {
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  skeletonShell: {
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(127,127,127,0.2)',
    marginVertical: 14,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
});