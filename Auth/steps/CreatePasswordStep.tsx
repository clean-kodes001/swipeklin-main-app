// Customer/src/components/Auth/steps/CreatePasswordStep.tsx
import React, { useState } from 'react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSelector, useDispatch } from 'react-redux';
import { Platform } from 'react-native';
import * as Device from 'expo-device';

import { Text, Button, Input, Screen } from '@ui';
import { useTheme } from '@theme';
import { HeaderWithStep } from './_shared';
import { AuthStackParamList } from '../AuthNavigator';
import { AppDispatch } from '../../Customer/src/state/store';
import { useAppTranslation } from '../../Customer/src/i18n';
import { RootState } from '../../Customer/src/state/slices/rootReducer';
import { register } from '../../Customer/src/state/actions/onboarding/register';
import { processError } from '../../Customer/src/lib/feedback/processError';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'CreatePassword'>;
type Route = RouteProp<AuthStackParamList, 'CreatePassword'>;

const CreatePasswordStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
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
        register({
          data: {
            email: route.params.email,
            otp: (route.params as any).otp,
            password,
            password_confirmation: confirm,
            marketing: (route.params as any).marketing,
            device_name: deviceName,
          },
        }),
      ).unwrap();

      if (!result?.token || !result?.user) {
        processError({
          message: t('auth.create_password.account_failed', {
            defaultValue: 'Could not create your account. Please try again.',
          }),
        });
        return;
      }

      navigation.navigate('ProfilePhoto', {
        signupData: {
          email: route.params.email,
          otp: (route.params as any).otp,
          marketing: (route.params as any).marketing,
          device_name: deviceName,
        },
      });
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
        label={t('auth.create_password.label', {
          defaultValue: 'Password',
        })}
        placeholder={t('auth.create_password.placeholder', {
          defaultValue: 'Enter your password',
        })}
        leftIcon="lock"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        containerStyle={{ marginBottom: spacing.md }}
      />

      <Input
        label={t('auth.create_password.confirm_label', {
          defaultValue: 'Confirm password',
        })}
        placeholder={t('auth.create_password.confirm_placeholder', {
          defaultValue: 'Re-enter your password',
        })}
        leftIcon="lock"
        secureTextEntry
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
        label={t('auth.create_password.continue', {
          defaultValue: 'Continue',
        })}
        onPress={handleContinue}
        disabled={!canContinue}
        loading={pending || submitting}
        size="lg"
        style={{ marginTop: spacing.xl }}
      />
    </Screen>
  );
};

export default CreatePasswordStep;