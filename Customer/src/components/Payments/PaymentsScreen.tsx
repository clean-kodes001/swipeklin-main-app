// src/components/Payments/PaymentsScreen.tsx
import React from 'react';
import { View, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Screen, AppBar, EmptyState } from '../../ui';
import { mockPayments } from '../../domain/mocks/mockPayment';
import type { MainStackParamList } from '../../navigation/types';

import PaymentRow from './PaymentRow';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function PaymentsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  return (
    <Screen padded={false}>
      {/* ── Header: back + title + circular + ───────────── */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('payments.title')}
          onBack={() => navigation.goBack()}
          rightAction={
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('PaymentMethod')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Add payment method"
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather name="plus" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          }
        />
      </View>

      {/* ── Body ────────────────────────────────────────── */}
      {mockPayments.length === 0 ? (
        <View style={{ flex: 1 }}>
          <EmptyState icon="credit-card" title={t('payments.empty')} />
        </View>
      ) : (
        <FlatList
          data={mockPayments}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <PaymentRow
              payment={item}
              onPress={() =>
                navigation.navigate('PaymentDetails', { paymentId: item.id })
              }
            />
          )}
        />
      )}
    </Screen>
  );
}