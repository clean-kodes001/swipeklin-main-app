// src/screens/dashboard/payments/AccountInfomation.tsx
import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Button, Input, Divider, Pill } from '@ui';
import { useAppTranslation } from '../../../i18n';
import { mockPayoutConfig } from '../../../domain/mocks';
import type { RootState } from '../../../state/store';
import type { MainStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList, 'AccountInfo'>;

type Mode = 'list' | 'add';

export default function AccountInfoScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const payment = useSelector((s: RootState) => s.user.payment);
  const config = payment ?? mockPayoutConfig;

  const accounts = config.bank_accounts ?? [];
  const needsStripeUpdate =
    !!config.account &&
    (config.account.payouts_enabled === false ||
      (config.account.requirements?.currently_due?.length ?? 0) > 0);

  const [mode, setMode] = useState<Mode>(accounts.length === 0 ? 'add' : 'list');
  const [holderName, setHolderName] = useState('');
  const [institutionNumber, setInstitutionNumber] = useState('');
  const [transitNumber, setTransitNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [saving, setSaving] = useState(false);

  const submitAccount = async () => {
    if (!holderName || !institutionNumber || !transitNumber || !accountNumber) {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('errors.required_field', { defaultValue: 'Please fill all fields.' }),
      );
      return;
    }
    setSaving(true);
    // Demo: no-op write
    await new Promise((r) => setTimeout(r, 700));
    setSaving(false);
    Alert.alert(
      t('common.saved', { defaultValue: 'Saved' }),
      t('payout.accountAdded', {
        defaultValue: 'Your bank account was added for payouts.',
      }),
    );
    setMode('list');
    setHolderName('');
    setInstitutionNumber('');
    setTransitNumber('');
    setAccountNumber('');
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('payout.title', { defaultValue: 'Payout accounts' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Stripe update banner */}
        {needsStripeUpdate && (
          <Card
            style={{
              borderColor: `${colors.warning}33`,
              backgroundColor: `${colors.warning}08`,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
              <Feather
                name="alert-triangle"
                size={16}
                color={colors.warning}
                style={{ marginTop: 2 }}
              />
              <View style={{ flex: 1 }}>
                <Text variant="bodySmall" style={{ fontWeight: '600' }}>
                  {t('payout.stripeUpdateNeeded', {
                    defaultValue: 'Stripe needs an update on your account.',
                  })}
                </Text>
                <Button
                  label={t('payout.emailStripeLink', {
                    defaultValue: 'Email me the Stripe link',
                  })}
                  variant="outline"
                  size="sm"
                  onPress={() =>
                    Alert.alert(
                      t('payout.stripeLinkSent', {
                        defaultValue: 'Check your email for your Stripe update link.',
                      }),
                    )
                  }
                  style={{ marginTop: spacing.sm }}
                />
              </View>
            </View>
          </Card>
        )}

        {/* List mode */}
        {mode === 'list' && (
          <>
            <View>
              <Text variant="h3" style={{ marginBottom: spacing.sm }}>
                {t('payout.title', { defaultValue: 'Your payout accounts' })}
              </Text>
              <Text variant="bodySmall" color="textSecondary" style={{ lineHeight: 20 }}>
                {t('payout.intro', {
                  defaultValue:
                    'Payouts land in your default account 24 hours after a job completes.',
                })}
              </Text>
            </View>

            {accounts.length === 0 ? (
              <Card>
                <Text variant="bodySmall" color="textMuted" align="center">
                  {t('payout.empty', {
                    defaultValue: 'No payout accounts yet. Add one below.',
                  })}
                </Text>
              </Card>
            ) : (
              accounts.map((acc) => (
                <Card key={acc.id} style={{ padding: spacing.md }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                    }}
                  >
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        backgroundColor: `${colors.primary}14`,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Feather name="credit-card" size={20} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="title" style={{ fontSize: 14 }}>
                        {acc.bank_name ?? 'Bank account'} ···· {acc.last4 ?? '----'}
                      </Text>
                      <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
                        {acc.account_holder_name ?? '—'}
                      </Text>
                    </View>
                    {acc.is_default && (
                      <Pill
                        label={t('payout.default', { defaultValue: 'Default' })}
                        tone="success"
                      />
                    )}
                  </View>
                </Card>
              ))
            )}

            <Button
              label={t('payout.add', { defaultValue: 'Add bank account' })}
              onPress={() => setMode('add')}
              size="lg"
            />
          </>
        )}

        {/* Add mode */}
        {mode === 'add' && (
          <>
            <View>
              <Text variant="h3" style={{ marginBottom: spacing.sm }}>
                {t('payout.add', { defaultValue: 'Add bank account' })}
              </Text>
              <Text variant="bodySmall" color="textSecondary" style={{ lineHeight: 20 }}>
                {t('payout.addIntro', {
                  defaultValue:
                    'Enter your Canadian bank account details. Payouts are sent via Stripe.',
                })}
              </Text>
            </View>

            <Card style={{ gap: spacing.md }}>
              <Input
                label={t('payout.accountHolder', { defaultValue: 'Account holder name' })}
                value={holderName}
                onChangeText={setHolderName}
                placeholder="Ada Okafor"
              />
              <Input
                label={t('payout.institution', {
                  defaultValue: 'Institution number (3 digits)',
                })}
                value={institutionNumber}
                onChangeText={(v) => setInstitutionNumber(v.replace(/[^0-9]/g, '').slice(0, 3))}
                placeholder="004"
                keyboardType="number-pad"
                maxLength={3}
              />
              <Input
                label={t('payout.transit', { defaultValue: 'Transit number (5 digits)' })}
                value={transitNumber}
                onChangeText={(v) => setTransitNumber(v.replace(/[^0-9]/g, '').slice(0, 5))}
                placeholder="00152"
                keyboardType="number-pad"
                maxLength={5}
              />
              <Input
                label={t('payout.accountNumber', { defaultValue: 'Account number' })}
                value={accountNumber}
                onChangeText={(v) => setAccountNumber(v.replace(/[^0-9]/g, '').slice(0, 12))}
                placeholder="1234567890"
                keyboardType="number-pad"
                maxLength={12}
              />
            </Card>

            <Button
              label={
                saving
                  ? t('common.please_wait', { defaultValue: 'Saving…' })
                  : t('common.save', { defaultValue: 'Save account' })
              }
              onPress={submitAccount}
              loading={saving}
              disabled={saving}
              size="lg"
            />

            {accounts.length > 0 && (
              <Button
                label={t('common.cancel', { defaultValue: 'Cancel' })}
                variant="ghost"
                onPress={() => setMode('list')}
                disabled={saving}
                size="lg"
              />
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}