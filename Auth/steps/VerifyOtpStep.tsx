// src/components/Auth/steps/VerifyOtpStep.tsx
import React, { useEffect, useRef, useState } from 'react';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../Customer/src/theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Screen } from '../../Customer/src/ui';
import { HeaderWithStep } from './_shared';
import type { AuthStackParamList } from '../../Customer/src/navigation/types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'VerifyOtp'>;
type Route = RouteProp<AuthStackParamList, 'VerifyOtp'>;

const VerifyOtpStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(30);
  const refs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  useEffect(() => {
    if (timer === 0) return;
    const id = setInterval(() => setTimer((p) => p - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const handleChange = (text: string, i: number) => {
    const next = [...otp];
    next[i] = text.replace(/[^0-9]/g, '');
    setOtp(next);
    if (text && i < 3) refs[i + 1].current?.focus();
    if (!text && i > 0) refs[i - 1].current?.focus();
  };

  const isComplete = otp.every((d) => d.length === 1);

  return (
    <Screen padded scroll>
      <HeaderWithStep onBack={() => navigation.goBack()} active={1} />
      <Text variant="h1" style={{ marginBottom: spacing.xs }}>{t('auth.verify_otp.title')}</Text>
      <Text variant="body" color="textSecondary" style={{ marginBottom: spacing.xl }}>
        {t('auth.verify_otp.subtitle_line_1')}{'\n'}
        <Text variant="body" color="textPrimary">{route.params.email}</Text>
      </Text>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginVertical: spacing.lg }}>
        {otp.map((digit, i) => (
          <TextInput
            key={i}
            ref={refs[i]}
            value={digit}
            onChangeText={(text) => handleChange(text, i)}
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

      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Text variant="bodySmall" color="textSecondary">{t('auth.verify_otp.didnt_receive')}</Text>
        <TouchableOpacity
          onPress={() => timer === 0 && setTimer(30)}
          disabled={timer > 0}
          style={{ marginTop: spacing.xs }}
        >
          <Text variant="bodySmall" color={timer === 0 ? 'primary' : 'textMuted'}>
            {timer > 0
              ? t('auth.verify_otp.resend_in', { seconds: String(timer).padStart(2, '0') })
              : t('auth.verify_otp.resend')}
          </Text>
        </TouchableOpacity>
      </View>

      <Button
        label={'Verify'}
        onPress={() => navigation.navigate('CreatePassword', { email: route.params.email })}
        disabled={!isComplete}
        size="lg"
      />
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={{ alignSelf: 'center', marginTop: spacing.lg }}
      >
        <Text variant="body" color="primary">{t('auth.verify_otp.change_email')}</Text>
      </TouchableOpacity>
    </Screen>
  );
};

export default VerifyOtpStep;