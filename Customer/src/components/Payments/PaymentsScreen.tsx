// Customer/src/components/Payments/PaymentsScreen.tsx
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View, FlatList, Animated, Easing, StyleSheet } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { Screen, AppBar, EmptyState, Button } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { MainStackParamList } from '../../navigation/types';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { getPayment } from '../../state/actions/payment/getPayment';
import { handleViewMore } from '../../lib/pagination';
import { safeCurrencyCode } from '../../lib/format';

import PaymentRow from './PaymentRow';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const normalize = (item: any) => ({
  id: String(item?.id ?? ''),
  amount: Number(item?.amount ?? 0),
  currency: safeCurrencyCode(item?.currency ?? item?.country?.currency, 'CAD'),
  status: String(item?.status ?? 'pending') as any,
  method: item?.gateway === 'stripe' ? 'Card' : item?.gateway ?? 'Card',
  date: item?.created_at ?? '',
  reference: String(item?.reference ?? item?.id ?? ''),
  type: item?.payment_type ?? 'payment',
  raw: item,
});

/* ───────────────────── Skeleton (matches real row) ───────────────────── */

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
  borderRadius = 6,
  style,
  baseColor,
  highlightColor,
}) => {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [baseColor, highlightColor],
  });

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor }, style]}
    />
  );
};

const PaymentRowSkeleton: React.FC<{
  baseColor: string;
  highlightColor: string;
  borderColor: string;
}> = ({ baseColor, highlightColor, borderColor }) => (
  <View style={[styles.skeletonRow, { borderColor }]}>
    <ShimmerBlock
      width={42}
      height={42}
      borderRadius={21}
      baseColor={baseColor}
      highlightColor={highlightColor}
    />
    <View style={{ flex: 1, marginLeft: 12 }}>
      <View style={styles.skeletonTopRow}>
        <ShimmerBlock
          width="45%"
          height={16}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
        <ShimmerBlock
          width={56}
          height={18}
          borderRadius={9}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
      </View>
      <View style={styles.skeletonMetaRow}>
        <ShimmerBlock
          width={54}
          height={14}
          borderRadius={6}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
        <ShimmerBlock
          width={90}
          height={12}
          baseColor={baseColor}
          highlightColor={highlightColor}
        />
      </View>
      <ShimmerBlock
        width="30%"
        height={12}
        style={{ marginTop: 6 }}
        baseColor={baseColor}
        highlightColor={highlightColor}
      />
    </View>
  </View>
);

const PaymentsSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const baseColor = `${colors.textMuted}14`;
  const highlightColor = `${colors.textMuted}2E`;
  const borderColor = colors.divider;

  return (
    <View
      style={{
        paddingHorizontal: spacing.lg,
        gap: spacing.md,
        paddingBottom: spacing.huge,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <PaymentRowSkeleton
          key={i}
          baseColor={baseColor}
          highlightColor={highlightColor}
          borderColor={borderColor}
        />
      ))}
    </View>
  );
};

/* ───────────────────────────── Screen ───────────────────────────── */

export default function PaymentsScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const { payments, allPending, pending } = useSelector(
    (s: RootState) => s.payment,
  );

  useFocusEffect(
    useCallback(() => {
      dispatch(getPayment());
    }, [dispatch]),
  );

  const normalized = useMemo(() => {
    const raw = (payments as any)?.data ?? [];
    return Array.isArray(raw) ? raw.map(normalize) : [];
  }, [payments]);

  const nextPageUrl = (payments as any)?.next_page_url ?? null;

  if (allPending && normalized.length === 0) {
    return (
      <Screen padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <AppBar
            title={t('payments.title')}
            onBack={() => navigation.goBack()}
          />
        </View>
        <PaymentsSkeleton count={6} />
      </Screen>
    );
  }

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('payments.title')}
          onBack={() => navigation.goBack()}
        />
      </View>

      {normalized.length === 0 ? (
        <View style={{ flex: 1 }}>
          <EmptyState icon="credit-card" title={t('payments.empty')} />
        </View>
      ) : (
        <FlatList
          data={normalized}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          onRefresh={() => dispatch(getPayment())}
          refreshing={allPending}
          renderItem={({ item }) => (
            <PaymentRow
              payment={item}
              onPress={() =>
                navigation.navigate('PaymentDetails', {
                  payment: item.raw,
                })
              }
            />
          )}
          ListFooterComponent={
            nextPageUrl ? (
              <View
                style={{
                  paddingTop: spacing.md,
                  alignItems: 'center',
                }}
              >
                <Button
                  label={t('common.more', { defaultValue: 'More' })}
                  variant="outline"
                  loading={pending}
                  onPress={() =>
                    handleViewMore({
                      dispatch,
                      pageUrl: nextPageUrl,
                      distructurer: 'payments',
                      setNextPage: () => {},
                      setPrevPage: () => {},
                      setPage: () => {},
                      setLastViewedList: () => {},
                    })
                  }
                />
              </View>
            ) : null
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 14,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  skeletonTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
});