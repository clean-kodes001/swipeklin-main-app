// src/components/Payments/PaymentDetailsScreen.tsx
import React from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, Ionicons } from '@expo/vector-icons';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Screen, AppBar, Card, Pill } from '../../ui';
import { formatDate, formatCurrency } from '../../lib/format';
import { mockPayments } from '../../domain/mocks/mockPayment';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'PaymentDetails'>;

const STATUS_META: Record<
  string,
  { tone: 'success' | 'warning' | 'danger' | 'neutral'; icon: any; color: string }
> = {
  paid: { tone: 'success', icon: 'check-circle', color: '#10B981' },
  pending: { tone: 'warning', icon: 'clock', color: '#FFB800' },
  failed: { tone: 'danger', icon: 'x-circle', color: '#EF4444' },
  refunded: { tone: 'neutral', icon: 'rotate-ccw', color: '#64748B' },
};

export default function PaymentDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const payment = mockPayments.find((p) => p.id === route.params.paymentId);

  // ── Fallback ─────────────────────────────────────────────
  if (!payment) {
    return (
      <Screen padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <AppBar
            title={t('payments.details')}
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
            Payment not found
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            align="center"
            style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}
          >
            This payment may have been removed or is no longer available.
          </Text>
          <Button
            label="Go back"
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ minWidth: 160 }}
          />
        </View>
      </Screen>
    );
  }

  const meta =
    STATUS_META[payment.status] ??
    { tone: 'neutral' as const, icon: 'info', color: colors.textMuted };

  const copyReference = async () => {
    await Clipboard.setStringAsync(payment.reference);
    Alert.alert(t('toasts.copied'));
  };

  return (
    <Screen padded={false}>
      {/* ── Header ──────────────────────────────────────── */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('payments.details')}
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
        {/* ── Hero: amount + status ───────────────────────── */}
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: spacing.md }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: `${meta.color}1A`,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.sm,
              }}
            >
              <Feather name={meta.icon} size={28} color={meta.color} />
            </View>
            <Text variant="caption" color="textMuted">
              {t('payments.fields.amount')}
            </Text>
            <Text variant="h1" style={{ marginTop: 4 }}>
              {formatCurrency(payment.amount, payment.currency)}
            </Text>
            <View style={{ marginTop: spacing.sm }}>
              <Pill
                label={payment.status.toUpperCase()}
                tone={meta.tone}
              />
            </View>
          </View>
        </Card>

        {/* ── Receipt-style breakdown ─────────────────────── */}
        <Card>
          <Text
            variant="label"
            color="textMuted"
            style={{
              marginBottom: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Transaction
          </Text>

          <DetailRow
            icon="calendar"
            label={t('payments.fields.date')}
            value={formatDate(payment.date)}
          />
          <DetailRow
            icon="credit-card"
            label={t('payments.fields.method')}
            value={payment.method}
          />
          <DetailRow
            icon="hash"
            label={t('payments.fields.reference')}
            value={payment.reference}
            onCopy={copyReference}
            isLast
          />
        </Card>

        {/* ── Actions ─────────────────────────────────────── */}
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <Button
            label="View receipt"
            variant="outline"
            leftIcon={
              <Feather name="download" size={16} color={colors.primary} />
            }
            onPress={() => {
              Alert.alert('Receipt', 'Receipt download coming soon.');
              // navigation.navigate('Receipt', { paymentId: payment.id })
            }}
            size="lg"
          />
          <Button
            label="Contact support"
            variant="ghost"
            leftIcon={
              <Feather name="help-circle" size={16} color={colors.primary} />
            }
            onPress={() => {
              // navigation.navigate('ContactUs')
              Alert.alert('Support', 'Support contact coming soon.');
            }}
            size="lg"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

// ── Sub-component ─────────────────────────────────────────
const DetailRow: React.FC<{
  icon: any;
  label: string;
  value: string;
  onCopy?: () => void;
  isLast?: boolean;
}> = ({ icon, label, value, onCopy, isLast }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: spacing.sm,
        borderBottomWidth: isLast ? 0 : 1,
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
        <TouchableOpacity
          onPress={onCopy}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={{ padding: 6, marginLeft: spacing.sm }}
        >
          <Feather name="copy" size={16} color={colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};