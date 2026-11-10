// src/components/Payments/PaymentRow.tsx
import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { Text, Pill } from '../../ui';
import { formatDate, formatCurrency } from '../../lib/format';
import type { Payment } from '../../domain/models/payment';

interface Props {
  payment: Payment;
  onPress?: () => void;
}

type Tone = 'success' | 'warning' | 'danger' | 'neutral';

const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  paid: { label: 'Paid', tone: 'success' },
  succeeded: { label: 'Paid', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  processing: { label: 'Pending', tone: 'warning' },
  outstanding: { label: 'Unpaid', tone: 'warning' },
  failed: { label: 'Failed', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'neutral' },
  written_off: { label: 'Written Off', tone: 'neutral' },
};

const TYPE_META: Record<string, { label: string; bg: string; fg: string }> = {
  credit: { label: 'Payment', bg: '#D1E7DD', fg: '#065F46' },
  debit: { label: 'Payment', bg: '#D1E7DD', fg: '#065F46' },
  payment: { label: 'Payment', bg: '#D1E7DD', fg: '#065F46' },
  refund: { label: 'Refund', bg: '#FFF3CD', fg: '#92400E' },
  penalty: { label: 'Penalty Fee', bg: '#F8D7DA', fg: '#991B1B' },
  tip: { label: 'Tip', bg: '#EDE9FE', fg: '#5B21B6' },
  fee: { label: 'Fee', bg: '#FEF3C7', fg: '#92400E' },
};

const truncateId = (s: string) => {
  if (!s) return '';
  return s.length > 14 ? `${s.slice(0, 8)}…${s.slice(-4)}` : s;
};

const PaymentRow: React.FC<Props> = ({ payment, onPress }) => {
  const { theme } = useTheme();
  const { colors } = theme;

  const statusKey = String(payment.status ?? '').toLowerCase();
  const statusMeta = STATUS_META[statusKey] ?? {
    label: payment.status ?? 'Pending',
    tone: 'neutral' as Tone,
  };

  const typeKey = String(payment.type ?? '').toLowerCase();
  const typeMeta = TYPE_META[typeKey] ?? TYPE_META.payment;

  const isRefund = typeKey === 'refund';
  const isPenalty = typeKey === 'penalty';
  const iconName = isRefund
    ? 'cash-refund'
    : isPenalty
    ? 'alert-circle-outline'
    : 'credit-card-outline';

  const iconColor = isRefund
    ? '#D97706'
    : isPenalty
    ? '#DC2626'
    : colors.primary;

  const iconBg = `${iconColor}18`;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.divider,
          },
        ]}
      >
        {/* Left icon */}
        <View style={[styles.iconBubble, { backgroundColor: iconBg }]}>
          <MaterialCommunityIcons
            name={iconName as any}
            size={22}
            color={iconColor}
          />
        </View>

        {/* Middle content */}
        <View style={styles.middle}>
          {/* Top row: amount + status pill */}
          <View style={styles.topRow}>
            <Text style={[styles.amount, { color: colors.textPrimary }]}>
              {formatCurrency(payment.amount, payment.currency)}
            </Text>
            <Pill label={statusMeta.label} tone={statusMeta.tone} />
          </View>

          {/* Meta row: type chip + payment id */}
          <View style={styles.metaRow}>
            <View style={[styles.typeChip, { backgroundColor: typeMeta.bg }]}>
              <Text style={[styles.typeChipText, { color: typeMeta.fg }]}>
                {typeMeta.label}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={[styles.metaId, { color: colors.textMuted }]}
            >
              {truncateId(payment.id)}
            </Text>
          </View>

          {/* Date */}
          <Text style={[styles.date, { color: colors.textMuted }]}>
            {formatDate(payment.date)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default PaymentRow;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconBubble: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  middle: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  amount: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  typeChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeChipText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  metaId: {
    fontSize: 11,
    flexShrink: 1,
    fontFamily: 'monospace',
  },
  date: {
    fontSize: 12,
    marginTop: 6,
  },
});