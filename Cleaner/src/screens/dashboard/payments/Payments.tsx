// src/screens/dashboard/payments/Payments.tsx
import React, { useMemo } from 'react';
import { View, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Pill, EmptyState, Divider } from '@ui';
import { useAppTranslation } from '../../../i18n';
import { formatCurrency, formatDateTime } from '../../../lib/format';
import { mockPayments } from '../../../domain/mocks';
import type { Payment, PaymentStatus } from '../../../domain/models/payment';
import type { MainStackParamList } from '../../../navigation/types';
import type { RootState, AppDispatch } from '../../../state/store';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const STATUS_TONE: Record<PaymentStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  paid: 'success',
  pending: 'warning',
  failed: 'danger',
  cancelled: 'danger',
  written_off: 'neutral',
  outstanding: 'warning',
  refunded: 'neutral',
};

const TYPE_ICON: Record<string, keyof typeof Feather.glyphMap> = {
  credit: 'arrow-down-circle',
  debit: 'arrow-up-circle',
  refund: 'rotate-ccw',
  penalty: 'alert-octagon',
};

export default function PaymentsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const payments = useSelector((s: RootState) => s.payment.payments);

  // Fall back to mocks when the slice is empty (demo)
  const list: Payment[] = useMemo(
    () => (payments.length > 0 ? payments : mockPayments),
    [payments],
  );

  const total = useMemo(
    () =>
      list
        .filter((p) => p.status === 'paid' && p.payment_type === 'credit')
        .reduce((sum, p) => sum + p.amount, 0),
    [list],
  );

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('payments.title', { defaultValue: 'Payments' })}
          rightAction={
            <TouchableOpacity
              onPress={() => navigation.navigate('AccountInfo')}
              hitSlop={8}
              activeOpacity={0.7}
            >
              <Feather name="settings" size={18} color={colors.primary} />
            </TouchableOpacity>
          }
        />

        {/* ── Hero: total earned ──────────────────────────── */}
        {list.length > 0 && (
          <Card style={{ marginBottom: spacing.md }}>
            <Text variant="caption" color="textMuted">
              {t('payments.totalEarned', { defaultValue: 'Total earned' })}
            </Text>
            <Text variant="h1" color="primary" style={{ marginTop: 4 }}>
              {formatCurrency(total, 'CAD $')}
            </Text>
            <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
              {list.length}{' '}
              {list.length === 1
                ? t('payments.transaction', { defaultValue: 'transaction' })
                : t('payments.transactions', { defaultValue: 'transactions' })}
            </Text>
          </Card>
        )}
      </View>

      {list.length === 0 ? (
        <EmptyState
          icon="credit-card"
          title={t('payments.empty', { defaultValue: 'No payments yet' })}
          description={t('payments.emptyBody', {
            defaultValue:
              'Once you complete a clean, your payout will appear here within 24 hours.',
          })}
        />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.sm,
          }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isPositive = item.payment_type === 'credit' || item.payment_type === 'refund';
            const sign = isPositive ? '+' : '-';
            return (
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('PaymentDetails', {
                    item: item as unknown as Record<string, unknown>,
                  })
                }
                activeOpacity={0.85}
              >
                <Card style={{ padding: spacing.md }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: isPositive
                          ? `${colors.success}14`
                          : `${colors.warning}14`,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Feather
                        name={TYPE_ICON[item.payment_type] ?? 'dollar-sign'}
                        size={18}
                        color={isPositive ? colors.success : colors.warning}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text variant="title" numberOfLines={1} style={{ fontSize: 15 }}>
                        {t(`payments.type.${item.payment_type}`, {
                          defaultValue:
                            item.payment_type === 'credit'
                              ? 'Payment'
                              : item.payment_type === 'refund'
                              ? 'Refund'
                              : item.payment_type === 'penalty'
                              ? 'Penalty fee'
                              : 'Payment',
                        })}
                      </Text>
                      <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
                        {formatDateTime(item.created_at)}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text
                        variant="title"
                        style={{
                          fontSize: 15,
                          color: isPositive ? colors.primary : colors.danger,
                        }}
                      >
                        {sign}
                        {formatCurrency(item.amount, item.country?.currency ?? 'CAD $')}
                      </Text>
                      <Pill
                        label={t(`payments.status.${item.status}`, {
                          defaultValue: item.status,
                        })}
                        tone={STATUS_TONE[item.status]}
                      />
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </Screen>
  );
}