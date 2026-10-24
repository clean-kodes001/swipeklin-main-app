// src/components/Payments/PaymentRow.tsx
import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme';
import { Text, Card, Pill } from '../../ui';
import { formatDate, formatCurrency } from '../../lib/format';
import type { Payment } from '../../domain/models/payment';

interface Props {
  payment: Payment;
  onPress?: () => void;
}

const STATUS_TONE: Record<Payment['status'], 'success' | 'warning' | 'danger' | 'neutral'> = {
  paid: 'success',
  pending: 'warning',
  failed: 'danger',
  refunded: 'neutral',
};

const PaymentRow: React.FC<Props> = ({ payment, onPress }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text variant="title">
              {formatCurrency(payment.amount, payment.currency)}
            </Text>
            <Text variant="bodySmall" color="textSecondary" style={{ marginTop: 2 }}>
              {payment.method}
            </Text>
            <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
              {formatDate(payment.date)}
            </Text>
          </View>
          <Pill label={payment.status.toUpperCase()} tone={STATUS_TONE[payment.status]} />
        </View>
      </Card>
    </TouchableOpacity>
  );
};

export default PaymentRow;