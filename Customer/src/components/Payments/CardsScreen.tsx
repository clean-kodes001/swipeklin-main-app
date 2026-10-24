// src/components/Payments/CardsScreen.tsx
import React, { useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather, Ionicons, FontAwesome5 } from '@expo/vector-icons';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Screen, AppBar, Card, EmptyState, Pill } from '../../ui';
import type { MainStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

interface CardModel {
  id: string;
  brand: 'Visa' | 'Mastercard' | 'Amex' | 'Discover' | string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

const INITIAL_CARDS: CardModel[] = [
  {
    id: 'card_1',
    brand: 'Visa',
    last4: '4242',
    expMonth: 12,
    expYear: 2027,
    isDefault: true,
  },
];

// Brand → icon + accent color
const BRAND_STYLE: Record<
  string,
  { icon: any; color: string; label: string }
> = {
  Visa: { icon: 'cc-visa', color: '#1A1F71', label: 'Visa' },
  Mastercard: { icon: 'cc-mastercard', color: '#EB001B', label: 'Mastercard' },
  Amex: { icon: 'cc-amex', color: '#006FCF', label: 'American Express' },
  Discover: { icon: 'cc-discover', color: '#FF6000', label: 'Discover' },
};

const getBrandStyle = (brand: string) =>
  BRAND_STYLE[brand] ?? {
    icon: 'credit-card',
    color: '#6B00D7',
    label: brand,
  };

export function CardsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [cards, setCards] = useState<CardModel[]>(INITIAL_CARDS);
  const [busyId, setBusyId] = useState<string | null>(null);

  const hasCards = cards.length > 0;

  // ── Set default ───────────────────────────────────────────
  const handleSetDefault = async (id: string) => {
    setBusyId(id);
    try {
      await new Promise((r) => setTimeout(r, 400)); // mock
      setCards((prev) =>
        prev.map((c) => ({ ...c, isDefault: c.id === id })),
      );
    } finally {
      setBusyId(null);
    }
  };

  // ── Remove ────────────────────────────────────────────────
  const handleRemove = (card: CardModel) => {
    Alert.alert(
      t('payments.cards.remove'),
      `${card.brand} •••• ${card.last4} — ${t('payments.cards.remove_confirm')}`,
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.remove'),
          style: 'destructive',
          onPress: async () => {
            setBusyId(card.id);
            try {
              await new Promise((r) => setTimeout(r, 400)); // mock
              setCards((prev) => {
                const next = prev.filter((c) => c.id !== card.id);
                // if we removed the default and there are still cards, promote the first
                if (card.isDefault && next.length > 0) {
                  next[0] = { ...next[0], isDefault: true };
                }
                return next;
              });
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen padded={false}>
      {/* ── Header ──────────────────────────────────────── */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('payments.cards.title')}
          onBack={() => navigation.goBack()}
        />
      </View>

      {/* ── Body ────────────────────────────────────────── */}
      {!hasCards ? (
        <View style={{ flex: 1 }}>
          <EmptyState
            icon="credit-card"
            title={t('payments.cards.empty')}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: spacing.lg,
            paddingBottom: spacing.huge,
            gap: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
        >
          {cards.map((c) => {
            const brand = getBrandStyle(c.brand);
            const busy = busyId === c.id;

            return (
              <Card key={c.id} style={{ padding: spacing.md }}>
                {/* ── Card header ────────────────────────── */}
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
                      {brand.label} •••• {c.last4}
                    </Text>
                    <Text
                      variant="bodySmall"
                      color="textSecondary"
                      style={{ marginTop: 2 }}
                    >
                      {t('payments.cards.expires', {
                        month: String(c.expMonth).padStart(2, '0'),
                        year: String(c.expYear),
                      })}
                    </Text>
                  </View>
                  {c.isDefault && (
                    <Pill label={t('payments.cards.default')} tone="success" />
                  )}
                </View>

                {/* ── Actions ────────────────────────────── */}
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
                        busy && !c.isDefault
                          ? '…'
                          : t('payments.cards.set_default')
                      }
                      variant="outline"
                      size="sm"
                      disabled={c.isDefault || busy}
                      onPress={() => handleSetDefault(c.id)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={t('payments.cards.remove')}
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onPress={() => handleRemove(c)}
                    />
                  </View>
                </View>
              </Card>
            );
          })}
        </ScrollView>
      )}

      {/* ── Add card (always pinned to bottom) ──────────── */}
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
          label={t('payments.cards.add')}
          leftIcon={
            <Feather
              name="plus"
              size={18}
              color={colors.textOnPrimary ?? '#FFF'}
            />
          }
          size="lg"
          onPress={() => {
            // navigation.navigate('AddCard')
            Alert.alert('Add card', 'Add-card flow coming soon.');
          }}
        />
      </View>
    </Screen>
  );
}

export default CardsScreen;