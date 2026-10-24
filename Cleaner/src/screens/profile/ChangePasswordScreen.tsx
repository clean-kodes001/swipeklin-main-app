// src/screens/profile/ChangePasswordScreen.tsx
import React, { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Button, Input, Card } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ChangePassword'>;

function scorePassword(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export default function ChangePasswordScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const strengthScore = scorePassword(next);
  const strengthLabel =
    strengthScore <= 2 ? t('profile.strength.weak', { defaultValue: 'Weak' }) :
    strengthScore === 3 ? t('profile.strength.fair', { defaultValue: 'Fair' }) :
    strengthScore === 4 ? t('profile.strength.good', { defaultValue: 'Good' }) :
    t('profile.strength.strong', { defaultValue: 'Strong' });
  const strengthColor =
    strengthScore <= 2 ? colors.danger :
    strengthScore === 3 ? colors.warning :
    strengthScore === 4 ? colors.primary :
    colors.success;

  const submit = async () => {
    const errs: Record<string, string> = {};
    if (!current) errs.current = t('errors.required_field', { defaultValue: 'Required' });
    if (!next || next.length < 8) errs.next = t('errors.password_short', { defaultValue: 'At least 8 characters' });
    if (next === current) errs.next = t('profile.err.differs', { defaultValue: 'Must differ from current password' });
    if (confirm !== next) errs.confirm = t('errors.password_mismatch', { defaultValue: 'Passwords don\'t match' });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    navigation.goBack();
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.changePasswordTitle', { defaultValue: 'Change password' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        keyboardShouldPersistTaps="handled"
      >
        <Card>
          <Input
            label={t('profile.currentPassword', { defaultValue: 'Current password' })}
            value={current}
            onChangeText={setCurrent}
            secureTextEntry
            leftIcon="lock"
            error={errors.current}
          />

          <Input
            label={t('profile.newPassword', { defaultValue: 'New password' })}
            value={next}
            onChangeText={setNext}
            secureTextEntry
            leftIcon="lock"
            error={errors.next}
            containerStyle={{ marginTop: spacing.md }}
          />

          {next.length > 0 && (
            <View style={{ marginTop: spacing.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text variant="caption" color="textMuted">
                  {t('profile.strengthLabel', { defaultValue: 'Strength' })}
                </Text>
                <Text variant="caption" style={{ color: strengthColor, fontWeight: '600' }}>
                  {strengthLabel}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <View
                    key={i}
                    style={{
                      flex: 1,
                      height: 3,
                      borderRadius: 2,
                      backgroundColor: i <= strengthScore ? strengthColor : colors.border,
                    }}
                  />
                ))}
              </View>
            </View>
          )}

          <Input
            label={t('profile.confirmPassword', { defaultValue: 'Confirm new password' })}
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            leftIcon="lock"
            error={errors.confirm}
            containerStyle={{ marginTop: spacing.md }}
          />
        </Card>

        <Card>
          <Text variant="caption" color="textMuted" style={{ marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {t('profile.tips', { defaultValue: 'Password tips' })}
          </Text>
          {[
            t('profile.tip.length', { defaultValue: 'At least 8 characters' }),
            t('profile.tip.mix', { defaultValue: 'Mix of letters and numbers' }),
            t('profile.tip.differs', { defaultValue: 'Different from your current password' }),
          ].map((tip, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Feather name="check" size={11} color={colors.primary} />
              <Text variant="caption" color="textSecondary">{tip}</Text>
            </View>
          ))}
        </Card>

        <Button
          label={saving ? t('common.please_wait', { defaultValue: 'Updating…' }) : t('common.save', { defaultValue: 'Update password' })}
          onPress={submit}
          loading={saving}
          disabled={saving}
          size="lg"
        />
      </ScrollView>
    </Screen>
  );
}