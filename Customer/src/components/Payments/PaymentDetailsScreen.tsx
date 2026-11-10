// Customer/src/components/Payments/PaymentDetailsScreen.tsx
import React, { useCallback } from 'react';
import { View, ScrollView, Alert, StyleSheet, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Screen, AppBar, Pill } from '@ui';
import {
  formatDate,
  formatCurrency,
  safeCurrencyCode,
} from '../../lib/format';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'PaymentDetails'>;

const STATUS_META: Record<
  string,
  {
    tone: 'success' | 'warning' | 'danger' | 'neutral';
    icon: any;
    color: string;
    label: string;
  }
> = {
  paid: { tone: 'success', icon: 'check-circle', color: '#10B981', label: 'Paid' },
  succeeded: { tone: 'success', icon: 'check-circle', color: '#10B981', label: 'Succeeded' },
  pending: { tone: 'warning', icon: 'clock', color: '#F59E0B', label: 'Pending' },
  processing: { tone: 'warning', icon: 'clock', color: '#F59E0B', label: 'Processing' },
  outstanding: { tone: 'warning', icon: 'clock', color: '#F59E0B', label: 'Outstanding' },
  failed: { tone: 'danger', icon: 'x-circle', color: '#EF4444', label: 'Failed' },
  cancelled: { tone: 'danger', icon: 'x-circle', color: '#EF4444', label: 'Cancelled' },
  refunded: { tone: 'neutral', icon: 'rotate-ccw', color: '#64748B', label: 'Refunded' },
  written_off: { tone: 'neutral', icon: 'info', color: '#64748B', label: 'Written off' },
};

const TYPE_LABEL: Record<string, string> = {
  payment: 'Payment',
  refund: 'Refund',
  tip: 'Tip',
  fee: 'Fee',
};

const PAYABLE_LABEL: Record<string, string> = {
  'App\\Models\\Clean': 'Cleaning',
  'App\\Models\\Booking': 'Booking',
};

const truncateMiddle = (s: string, head = 10, tail = 6) => {
  if (!s) return '';
  if (s.length <= head + tail + 3) return s;
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
};

export default function PaymentDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  // Full record passed from PaymentsScreen — no fetch needed
  const payment: any = (route.params as any)?.payment ?? null;

  // ── Defensive guard ───────────────────────────────────────
  if (!payment?.id) {
    return (
      <Screen padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <AppBar
            title={t('payments.details', { defaultValue: 'Payment details' })}
            onBack={() => navigation.goBack()}
          />
        </View>
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <Feather name="alert-circle" size={48} color={colors.textMuted} />
          <Text variant="title" style={{ marginTop: spacing.md }}>
            Payment not available
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={{ marginTop: spacing.xs, textAlign: 'center' }}
          >
            Open this payment again from your payments list.
          </Text>
          <Button
            label="Go back"
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ marginTop: spacing.lg, minWidth: 160 }}
          />
        </View>
      </Screen>
    );
  }

  const currency = safeCurrencyCode(
    payment?.currency ?? payment?.country?.currency,
    'CAD',
  );

  const statusKey = String(payment.status ?? 'pending').toLowerCase();
  const meta =
    STATUS_META[statusKey] ?? {
      tone: 'neutral' as const,
      icon: 'info',
      color: colors.textMuted,
      label: String(payment.status ?? 'Pending'),
    };

  const typeLabel = TYPE_LABEL[payment.payment_type] ?? payment.payment_type ?? 'Payment';
  const payableLabel =
    PAYABLE_LABEL[String(payment.payable_type ?? '')] ??
    (payment.payable_type ? String(payment.payable_type).split('\\').pop() : null);

  const reference = String(payment.reference ?? payment.id ?? '');
  const gatewayTxtId = payment.gateway_txt_id ?? null;

  const copy = useCallback(async (value: string, label: string) => {
    await Clipboard.setStringAsync(value);
    Alert.alert(
      t('toasts.copied', { defaultValue: 'Copied' }),
      `${label} copied to clipboard`,
    );
  }, [t]);

  const shareReceipt = useCallback(async () => {
    try {
      await Share.share({
        message:
          `Receipt — ${typeLabel}\n` +
          `Amount: ${formatCurrency(Number(payment.amount ?? 0), currency)}\n` +
          `Status: ${meta.label}\n` +
          `Date: ${formatDate(payment.created_at ?? '')}\n` +
          `Reference: ${reference}\n` +
          `Payment ID: ${payment.id}`,
      });
    } catch (err) {
      // user cancelled — ignore
    }
  }, [payment, currency, meta.label, typeLabel, reference, typeLabel]);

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
        {/* ───────────────── Receipt shell ───────────────── */}
        <View
          style={[
            styles.receipt,
            {
              backgroundColor: colors.surface,
              borderColor: colors.divider,
              shadowColor: '#000',
            },
          ]}
        >
          {/* Top tear-off strip with status color */}
          <View
            style={{
              backgroundColor: `${meta.color}14`,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.divider,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: `${meta.color}26`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name={meta.icon} size={18} color={meta.color} />
                </View>
                <View>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}
                  >
                    {typeLabel} receipt
                  </Text>
                  <Text variant="title" style={{ marginTop: 1 }}>
                    {formatCurrency(Number(payment.amount ?? 0), currency)}
                  </Text>
                </View>
              </View>
              <Pill label={meta.label.toUpperCase()} tone={meta.tone} />
            </View>
          </View>

          {/* Itemised body */}
          <View style={{ padding: spacing.lg }}>
            {/* Single line item so the "total" has something to sum */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <Text variant="body" style={{ fontWeight: '600' }}>
                  {payment.description ?? 'Payment processing'}
                </Text>
                {!!payableLabel && (
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ marginTop: 2 }}
                  >
                    Linked to {payableLabel}
                    {payment.payable_id
                      ? ` · ${truncateMiddle(String(payment.payable_id), 6, 4)}`
                      : ''}
                  </Text>
                )}
              </View>
              <Text variant="body" style={{ fontWeight: '600' }}>
                {formatCurrency(Number(payment.amount ?? 0), currency)}
              </Text>
            </View>

            {/* Dashed divider */}
            <View style={styles.dashedDivider}>
              {Array.from({ length: 60 }).map((_, i) => (
                <View
                  key={i}
                  style={{
                    width: 4,
                    height: 1,
                    marginRight: 4,
                    backgroundColor: colors.divider,
                  }}
                />
              ))}
            </View>

            {/* Total row */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: spacing.md,
              }}
            >
              <Text variant="body" style={{ fontWeight: '700' }}>
                Total
              </Text>
              <Text variant="h3">
                {formatCurrency(Number(payment.amount ?? 0), currency)}
              </Text>
            </View>

            {/* ── Meta grid ── */}
            <View style={{ gap: 0 }}>
              <DetailRow
                icon="calendar"
                label={t('payments.fields.date', { defaultValue: 'Date' })}
                value={formatDate(payment.created_at ?? '')}
              />
              <DetailRow
                icon="credit-card"
                label={t('payments.fields.method', { defaultValue: 'Method' })}
                value={
                  payment.gateway === 'stripe'
                    ? 'Card (Stripe)'
                    : payment.payment_method ?? payment.gateway ?? 'Card'
                }
              />
              <DetailRow
                icon="globe"
                label={t('payments.fields.gateway', { defaultValue: 'Gateway' })}
                value={String(payment.gateway ?? '—')}
              />
              <DetailRow
                icon="hash"
                label={t('payments.fields.reference', { defaultValue: 'Reference' })}
                value={truncateMiddle(reference)}
                onCopy={() => copy(reference, 'Reference')}
              />
              {!!gatewayTxtId && (
                <DetailRow
                  icon="cpu"
                  label="Stripe Payment Intent"
                  value={truncateMiddle(String(gatewayTxtId))}
                  onCopy={() => copy(String(gatewayTxtId), 'Payment intent')}
                />
              )}
              <DetailRow
                icon="file-text"
                label="Payment ID"
                value={String(payment.id)}
                onCopy={() => copy(String(payment.id), 'Payment ID')}
                isLast
              />
            </View>

            {/* ── Status message (gateway_message) ── */}
            {!!payment.gateway_message && (
              <View
                style={{
                  marginTop: spacing.md,
                  padding: spacing.sm,
                  borderRadius: radius.md ?? 10,
                  backgroundColor: `${meta.color}10`,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: `${meta.color}40`,
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <Feather
                  name="info"
                  size={14}
                  color={meta.color}
                  style={{ marginTop: 2 }}
                />
                <Text
                  variant="caption"
                  style={{ flex: 1, color: meta.color, fontWeight: '600' }}
                >
                  {payment.gateway_message}
                </Text>
              </View>
            )}
          </View>

          {/* Tear-off footer strip */}
          <View
            style={{
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.lg,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: colors.divider,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: `${colors.textMuted}08`,
            }}
          >
            <Text variant="caption" color="textMuted">
              {t('payments.receipt_footer', {
                defaultValue: 'Swipeklin · thank you',
              })}
            </Text>
            <Text
              variant="caption"
              color="textMuted"
              style={{ fontFamily: 'monospace' }}
            >
              {truncateMiddle(String(payment.id), 6, 4)}
            </Text>
          </View>
        </View>

       

     
      </ScrollView>
    </Screen>
  );
}

/* ───────────────────────── Small components ───────────────────────── */

const DetailRow: React.FC<{
  icon: any;
  label: string;
  value: string;
  onCopy?: () => void;
  isLast?: boolean;
}> = ({ icon, label, value, onCopy, isLast }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: spacing.sm,
        borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
      }}
    >
      <Feather
        name={icon}
        size={16}
        color={colors.textMuted}
        style={{ marginTop: 2, marginRight: spacing.sm }}
      />
      <View style={{ flex: 1 }}>
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        <Text variant="body" style={{ marginTop: 2 }} numberOfLines={2}>
          {value}
        </Text>
      </View>
      {onCopy && (
        <Button
          label={t('common.copy', { defaultValue: 'Copy' })}
          variant="ghost"
          size="sm"
          onPress={onCopy}
          style={{ paddingHorizontal: 6 }}
        />
      )}
    </View>
  );
};

const MetaChip: React.FC<{
  icon: any;
  label: string;
  value: string;
  isLast?: boolean;
}> = ({ icon, label, value, isLast }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Feather name={icon} size={13} color={colors.textMuted} />
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
      </View>
      <Text
        variant="caption"
        numberOfLines={1}
        style={{ flexShrink: 1, textAlign: 'right', fontWeight: '600' }}
      >
        {value}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  receipt: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
   
  },
  dashedDivider: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: 14,
    opacity: 0.6,
  },
  secondaryCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
});