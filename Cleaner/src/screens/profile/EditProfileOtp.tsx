// src/screens/profile/EditProfileOtp.tsx
import React, { useRef, useState } from 'react';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Button, Card } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'EditProfileOtp'>;
type Route = RouteProp<ProfileStackParamList, 'EditProfileOtp'>;

export default function EditProfileOtpScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const { data } = route.params;
  const [otp, setOtp] = useState(['', '', '', '']);
  const [saving, setSaving] = useState(false);
  const refs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  const onChange = (text: string, i: number) => {
    const next = [...otp];
    next[i] = text.replace(/[^0-9]/g, '');
    setOtp(next);
    if (text && i < 3) refs[i + 1].current?.focus();
    if (!text && i > 0) refs[i - 1].current?.focus();
  };

  const isComplete = otp.every((d) => d.length === 1);

  const submit = async () => {
    if (!isComplete) return;
    setSaving(true);
    // Simulate API: replace with real dispatch
    await new Promise((r) => setTimeout(r, 700));
    setSaving(false);
    navigation.goBack();
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.otpTitle', { defaultValue: 'Enter code' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <View style={{ padding: spacing.lg, flex: 1 }}>
        <Card>
          <Text
            variant="body"
            color="textSecondary"
            align="center"
            style={{ lineHeight: 22, marginBottom: spacing.lg }}
          >
            {t('profile.otpSent', {
              defaultValue: 'We sent a 4-digit code to confirm your change.',
            })}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 12,
              marginVertical: spacing.md,
            }}
          >
            {otp.map((digit, i) => (
              <TextInput
                key={i}
                ref={refs[i]}
                value={digit}
                onChangeText={(text) => onChange(text, i)}
                keyboardType="numeric"
                maxLength={1}
                style={{
                  width: 58,
                  height: 62,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: digit ? colors.primary : colors.border,
                  backgroundColor: colors.surface,
                  textAlign: 'center',
                  fontFamily: 'poppins-semibold',
                  fontSize: 22,
                  color: colors.textPrimary,
                }}
              />
            ))}
          </View>

          <TouchableOpacity
            onPress={submit}
            disabled={!isComplete || saving}
            activeOpacity={0.7}
            style={{ alignSelf: 'center', marginTop: spacing.md }}
          >
            <Text variant="bodySmall" color="primary">
              {t('profile.otpResend', { defaultValue: 'Resend code' })}
            </Text>
          </TouchableOpacity>
        </Card>

        <Button
          label={t('common.confirm', { defaultValue: 'Confirm' })}
          onPress={submit}
          disabled={!isComplete || saving}
          loading={saving}
          size="lg"
          style={{ marginTop: spacing.lg }}
        />
      </View>
    </Screen>
  );
}