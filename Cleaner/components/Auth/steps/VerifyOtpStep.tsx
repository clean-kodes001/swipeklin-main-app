// Cleaner/components/Auth/steps/VerifyOtpStep.tsx
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import * as Device from 'expo-device';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button } from '../../../ui';
import { useTheme } from '@theme';
import type { AuthStackParamList } from '../../../navigation/types';

import { HeaderWithStep } from './_shared';
import { register } from '../../../store/actions/onboarding/register';
import { processError } from '../../../lib/feedback/processError';
import { AppDispatch, RootState } from '@/Cleaner/store/store';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'VerifyOtp'>;
type Route = RouteProp<AuthStackParamList, 'VerifyOtp'>;

const VerifyOtpStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, radius } = theme;

  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(30);
  const [verifying, setVerifying] = useState(false);
  const pending = useSelector((s: RootState) => s.user.pending);

  const refs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  useEffect(() => {
    if (timer === 0) return;
    const id = setInterval(() => setTimer(p => p - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const handleChange = (text: string, i: number) => {
    const next = [...otp];
    next[i] = text.replace(/[^0-9]/g, '');
    setOtp(next);
    if (text && i < 3) refs[i + 1].current?.focus();
    if (!text && i > 0) refs[i - 1].current?.focus();
  };

  const isComplete = otp.every(d => d.length === 1);
  const busy = verifying || pending;

  const handleContinue = async () => {
    const code = otp.join('');
    if (code.length !== 4 || busy) return;
    setVerifying(true);
    try {
      const result = await dispatch(
        register({
          data: {
            email: route.params.email,
            otp: code,
            registered: true,
            device_name: Device.deviceName ?? `${Platform.OS}-device`,
          },
        } as any),
      ).unwrap();

      if (result?.token && result?.user) return;

      navigation.navigate('CreatePassword', {
        email: route.params.email,
        otp: code,
        marketing: route.params?.marketing,
      });
    } catch (error) {
      processError(error);
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (busy) return;
    try {
      await dispatch(
        register({
          data: {
            email: route.params.email,
            device_name: Device.deviceName ?? `${Platform.OS}-device`,
          },
        } as any),
      ).unwrap();
      setTimer(30);
    } catch (error) {
      processError(error);
    }
  };

  return (
    <Screen padded scroll>
      <HeaderWithStep onBack={() => navigation.goBack()} active={1} />

      <Text variant="h1" style={{ marginBottom: spacing.xs }}>
        {t('auth.verify_otp.title', { defaultValue: 'Verify your email' })}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        style={{ marginBottom: spacing.xl }}
      >
        {t('auth.verify_otp.subtitle_line_1', {
          defaultValue: 'Enter the 4-digit code we sent to',
        })}
        {'\n'}
        <Text variant="body" color="textPrimary" weight="semibold">
          {route.params.email}
        </Text>
      </Text>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          gap: 12,
          marginVertical: spacing.lg,
        }}
      >
        {otp.map((digit, i) => (
          <TextInput
            key={i}
            ref={refs[i]}
            value={digit}
            onChangeText={text => handleChange(text, i)}
            keyboardType="numeric"
            maxLength={1}
            editable={!busy}
            style={{
              width: 58,
              height: 62,
              borderRadius: radius.md,
              borderWidth: 1.5,
              borderColor: digit ? colors.primary : colors.border,
              backgroundColor: colors.surface,
              color: colors.textPrimary,
              textAlign: 'center',
              fontSize: 22,
              fontFamily: theme.fonts.semibold,
            }}
          />
        ))}
      </View>

      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Text variant="bodySmall" color="textSecondary">
          {t('auth.verify_otp.didnt_receive', {
            defaultValue: "Didn't receive the code?",
          })}
        </Text>
        <Pressable
          onPress={() => timer === 0 && handleResend()}
          disabled={timer > 0 || busy}
          style={{ marginTop: spacing.xs }}
        >
          <Text
            variant="bodySmall"
            color={timer === 0 ? 'primary' : 'textMuted'}
            weight="semibold"
          >
            {timer > 0
              ? t('auth.verify_otp.resend_in', {
                  seconds: String(timer).padStart(2, '0'),
                  defaultValue: 'Resend in {{seconds}}s',
                })
              : t('auth.verify_otp.resend', { defaultValue: 'Resend' })}
          </Text>
        </Pressable>
      </View>

      <Button
        label={
          busy
            ? t('auth.verify_otp.verifying', { defaultValue: 'Verifying…' })
            : t('common.continue', { defaultValue: 'Continue' })
        }
        onPress={handleContinue}
        disabled={!isComplete || busy}
        loading={busy}
        size="lg"
        fullWidth
      />

      <Button
        label={t('auth.verify_otp.change_email', {
          defaultValue: 'Change email',
        })}
        variant="ghost"
        onPress={() => navigation.goBack()}
        size="sm"
        style={{ alignSelf: 'center', marginTop: spacing.lg }}
      />
    </Screen>
  );
};

export default VerifyOtpStep;