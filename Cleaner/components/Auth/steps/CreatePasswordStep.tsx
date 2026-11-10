// Cleaner/components/Auth/steps/CreatePasswordStep.tsx
import React, { useState } from 'react';
import { Platform } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import * as Device from 'expo-device';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button, Input } from '../../../ui';
import { useTheme } from '@theme';
import type { AuthStackParamList } from '../../../navigation/types';

import { HeaderWithStep } from './_shared';
import { register } from '../../../store/actions/onboarding/register';
import { getOnboardingStatus } from '../../../store/actions/profile/getOnboardingStatus';
import { processError } from '../../../lib/feedback/processError';
import { AppDispatch, RootState } from '@/Cleaner/store/store';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'CreatePassword'>;
type Route = RouteProp<AuthStackParamList, 'CreatePassword'>;

const CreatePasswordStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { spacing } = theme;

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pending = useSelector((s: RootState) => s.user.pending);
  const passwordsMatch = password.length > 0 && password === confirm;
  const canContinue =
    password.length >= 8 && passwordsMatch && !pending && !submitting;

  const handleContinue = async () => {
    if (!canContinue) return;
    const deviceName = Device.deviceName ?? `${Platform.OS}-device`;
    setSubmitting(true);
    try {
      const result = await dispatch(
        register(({
          data: {
            email: route.params.email,
            otp: (route.params as any).otp,
            password,
            password_confirmation: confirm,
            marketing: (route.params as any).marketing,
            device_name: deviceName,
          },
        } as never)),
      ).unwrap();

      if (!result?.token || !result?.user) {
        processError({
          message: t('auth.create_password.account_failed', {
            defaultValue: 'Could not create your account. Please try again.',
          }),
        });
        return;
      }

      // Safety net: if the register thunk could not fetch onboarding status
      // (offline blip, backend hiccup), fetch it now. RootNavigator already
      // has `user`, so it will be waiting; landing this status lets it pick
      // step1 instead of falling back to Tabs.
      if (!result.onboardingStatus) {
        try {
          await dispatch(getOnboardingStatus() as any).unwrap();
        } catch {
          // RootNavigator's 6s timeout + step1 fallback covers this.
        }
      }
      // Auth tree flips to MainStack when `user` + `onboardingStatus` land
      // in Redux. No navigation needed here.
    } catch (error) {
      processError(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen padded scroll keyboardAvoiding>
      <HeaderWithStep onBack={() => navigation.goBack()} active={2} />

      <Text variant="h1" style={{ marginBottom: spacing.xs }}>
        {t('auth.create_password.title', {
          defaultValue: 'Create a password',
        })}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        style={{ marginBottom: spacing.xl }}
      >
        {t('auth.create_password.subtitle', {
          defaultValue:
            'Use at least 8 characters. A strong password keeps your account safe.',
        })}
      </Text>

      <Input
        label={t('auth.create_password.label', { defaultValue: 'Password' })}
        placeholder={t('auth.create_password.placeholder', {
          defaultValue: 'Enter your password',
        })}
        leftIcon="lock"
        secure
        value={password}
        onChangeText={setPassword}
      />

      <Input
        label={t('auth.create_password.confirm_label', {
          defaultValue: 'Confirm password',
        })}
        placeholder={t('auth.create_password.confirm_placeholder', {
          defaultValue: 'Re-enter your password',
        })}
        leftIcon="lock"
        secure
        value={confirm}
        onChangeText={setConfirm}
        error={
          confirm.length > 0 && password !== confirm
            ? t('auth.create_password.mismatch', {
                defaultValue: 'Passwords do not match',
              })
            : undefined
        }
      />

      <Button
        label={t('auth.create_password.continue', { defaultValue: 'Continue' })}
        onPress={handleContinue}
        disabled={!canContinue}
        loading={pending || submitting}
        size="lg"
        fullWidth
        style={{ marginTop: spacing.lg }}
      />
    </Screen>
  );
};

export default CreatePasswordStep;