// src/screens/dashboard/payments/PaymentDetails.tsx
import React from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Pill, Divider } from '@ui';
import { useAppTranslation } from '../../../i18n';
import { formatCurrency, formatDateTime } from '../../../lib/format';
import type { Payment, PaymentStatus } from '../../../domain/models/payment';
import type { MainStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList, 'PaymentDetails'>;
type Route = RouteProp<MainStackParamList, 'PaymentDetails'>;

const STATUS_TONE: Record<PaymentStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  paid: 'success',
  pending: 'warning',
  failed: 'danger',
  cancelled: 'danger',
  written_off: 'neutral',
  outstanding: 'warning',
  refunded: 'neutral',
};

const DetailRow: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  isLast?: boolean;
}> = ({ icon, label, value, isLast }) => {
  const { theme } = useTheme();
  const { spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: spacing.sm,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: theme.colors.divider,
      }}
    >
      <Feather
        name={icon}
        size={15}
        color={theme.colors.textMuted}
        style={{ marginTop: 2, marginRight: spacing.sm }}
      />
      <View style={{ flex: 1 }}>
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        <Text variant="bodySmall" style={{ marginTop: 2, fontWeight: '600' }}>
          {value}
        </Text>
      </View>
    </View>
  );
};

export default function PaymentDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const payment = route.params.item as unknown as Payment;
  const isPositive = payment.payment_type === 'credit' || payment.payment_type === 'refund';
  const sign = isPositive ? '+' : '-';

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('payments.details', { defaultValue: 'Payment details' })}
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
        {/* Hero amount */}
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: isPositive
                  ? `${colors.success}14`
                  : `${colors.warning}14`,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.sm,
              }}
            >
              <Feather
                name={isPositive ? 'arrow-down-circle' : 'arrow-up-circle'}
                size={28}
                color={isPositive ? colors.success : colors.warning}
              />
            </View>
            <Text variant="caption" color="textMuted">
              {t(`payments.type.${payment.payment_type}`, {
                defaultValue: payment.payment_type === 'credit' ? 'Payment' : 'Refund',
              })}
            </Text>
            <Text
              variant="h1"
              style={{
                marginTop: 4,
                color: isPositive ? colors.primary : colors.danger,
              }}
            >
              {sign}
              {formatCurrency(payment.amount, payment.country?.currency ?? 'CAD $')}
            </Text>
            <View style={{ marginTop: spacing.sm }}>
              <Pill
                label={t(`payments.status.${payment.status}`, { defaultValue: payment.status })}
                tone={STATUS_TONE[payment.status]}
              />
            </View>
          </View>
        </Card>

        {/* Details */}
        <Card>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              marginBottom: spacing.xs,
            }}
          >
            {t('payments.transaction', { defaultValue: 'Transaction' })}
          </Text>

          <DetailRow
            icon="calendar"
            label={t('payments.date', { defaultValue: 'Date' })}
            value={formatDateTime(payment.created_at)}
          />
          <DetailRow
            icon="hash"
            label={t('payments.reference', { defaultValue: 'Reference' })}
            value={payment.id}
          />
          <DetailRow
            icon="credit-card"
            label={t('payments.method', { defaultValue: 'Method' })}
            value={t('payments.bankTransfer', { defaultValue: 'Bank transfer' })}
            isLast
          />
        </Card>

        <Divider />

        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ paddingVertical: spacing.sm }}
        >
          {t('payments.footnote', {
            defaultValue:
              'Questions about this payout? Contact support from the Profile tab.',
          })}
        </Text>
      </ScrollView>
    </Screen>
  );
}