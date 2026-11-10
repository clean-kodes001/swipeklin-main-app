// Cleaner/components/Auth/steps/ForgotPasswordSheet.tsx
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import * as Device from 'expo-device';
import { useTranslation } from 'react-i18next';

import { Modal, Text, Input, Button } from '../../../ui';
import { useTheme } from '@theme';

import { forgotPasswordSendOtp } from '../../../store/actions/onboarding/forgotPasswordSendOtp';
import { forgotPasswordReset } from '../../../store/actions/onboarding/forgotPasswordReset';
import { processError } from '../../../lib/feedback/processError';
import { AppDispatch } from '@/Cleaner/store/store';

interface Props {
  visible: boolean;
  onClose: () => void;
  initialEmail?: string;
}

type Step = 'email' | 'code' | 'success';

const ForgotPasswordSheet: React.FC<Props> = ({
  visible,
  onClose,
  initialEmail = '',
}) => {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { spacing, colors } = theme;
  const dispatch = useDispatch<AppDispatch>();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setStep('email');
      setEmail(initialEmail);
      setCode('');
      setNewPassword('');
      setError('');
    }
  }, [visible, initialEmail]);

  const handleSendCode = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError(
        t('auth.forgot_password.email_invalid', {
          defaultValue: 'Enter a valid email address',
        }),
      );
      return;
    }
    setError('');
    setSending(true);
    try {
      await dispatch(
        forgotPasswordSendOtp({
          username: email.trim(),
          device_name: Device.deviceName ?? `${Platform.OS}-device`,
        } as never),
      ).unwrap();
      setStep('code');
    } catch (err) {
      processError(err);
      setError(
        t('auth.forgot_password.send_failed', {
          defaultValue: 'Could not send reset code. Try again.',
        }),
      );
    } finally {
      setSending(false);
    }
  };

  const handleResetPassword = async () => {
    if (code.trim().length < 4) {
      setError(
        t('auth.forgot_password.code_invalid', {
          defaultValue: 'Enter the 4-digit code we sent you',
        }),
      );
      return;
    }
    if (newPassword.length < 8) {
      setError(
        t('auth.forgot_password.password_too_short', {
          defaultValue: 'Password must be at least 8 characters',
        }),
      );
      return;
    }
    setError('');
    setResetting(true);
    try {
      await dispatch(
        forgotPasswordReset({
          username: email.trim(),
          otp: code.trim(),
          password: newPassword,
          password_confirmation: newPassword,
          device_name: Device.deviceName ?? `${Platform.OS}-device`,
        } as never),
      ).unwrap();
      setStep('success');
    } catch (err) {
      processError(err);
      setError(
        t('auth.forgot_password.reset_failed', {
          defaultValue: 'Invalid or expired code. Try again.',
        }),
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <Modal visible={visible} onClose={onClose} variant="sheet">
      {step === 'email' ? (
        <View>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
              marginBottom: spacing.md,
            }}
          >
            <Feather name="lock" size={24} color={colors.primary} />
          </View>

          <Text
            variant="h3"
            align="center"
            style={{ marginBottom: spacing.xs }}
          >
            {t('auth.forgot_password.email_title', {
              defaultValue: 'Forgot password?',
            })}
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            align="center"
            style={{ marginBottom: spacing.lg }}
          >
            {t('auth.forgot_password.email_subtitle', {
              defaultValue:
                "Enter your email and we'll send you a code to reset it.",
            })}
          </Text>

          <Input
            label={t('auth.forgot_password.email_label', {
              defaultValue: 'Email',
            })}
            placeholder={t('auth.forgot_password.email_placeholder', {
              defaultValue: 'you@example.com',
            })}
            leftIcon="mail"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={txt => {
              setEmail(txt);
              setError('');
            }}
            error={error || undefined}
          />

          <Button
            label={
              sending
                ? t('auth.forgot_password.sending', { defaultValue: 'Sending…' })
                : t('auth.forgot_password.send_code', {
                    defaultValue: 'Send reset code',
                  })
            }
            onPress={handleSendCode}
            disabled={sending}
            loading={sending}
            size="lg"
            fullWidth
          />
          <Button
            label={t('common.cancel', { defaultValue: 'Cancel' })}
            variant="ghost"
            onPress={onClose}
            size="sm"
            style={{ marginTop: spacing.sm }}
          />
        </View>
      ) : step === 'code' ? (
        <View>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
              marginBottom: spacing.md,
            }}
          >
            <Feather name="key" size={24} color={colors.primary} />
          </View>

          <Text
            variant="h3"
            align="center"
            style={{ marginBottom: spacing.xs }}
          >
            {t('auth.forgot_password.code_title', {
              defaultValue: 'Check your email',
            })}
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            align="center"
            style={{ marginBottom: spacing.lg }}
          >
            {t('auth.forgot_password.code_subtitle', {
              defaultValue: 'We sent a 4-digit code to',
            })}{' '}
            <Text variant="bodySmall" weight="semibold" color="textPrimary">
              {email}
            </Text>
          </Text>

          <Input
            label={t('auth.forgot_password.code_label', {
              defaultValue: 'Reset code',
            })}
            placeholder={t('auth.forgot_password.code_placeholder', {
              defaultValue: 'Enter 4-digit code',
            })}
            leftIcon="hash"
            keyboardType="numeric"
            maxLength={4}
            value={code}
            onChangeText={txt => {
              setCode(txt.replace(/[^0-9]/g, ''));
              setError('');
            }}
          />

          <Input
            label={t('auth.forgot_password.new_password_label', {
              defaultValue: 'New password',
            })}
            placeholder={t('auth.forgot_password.new_password_placeholder', {
              defaultValue: 'At least 8 characters',
            })}
            leftIcon="lock"
            secure
            value={newPassword}
            onChangeText={txt => {
              setNewPassword(txt);
              setError('');
            }}
            error={error || undefined}
          />

          <Button
            label={
              resetting
                ? t('auth.forgot_password.resetting', {
                    defaultValue: 'Resetting…',
                  })
                : t('auth.forgot_password.reset_password', {
                    defaultValue: 'Reset password',
                  })
            }
            onPress={handleResetPassword}
            disabled={resetting}
            loading={resetting}
            size="lg"
            fullWidth
          />
          <Button
            label={t('common.back', { defaultValue: 'Back' })}
            variant="ghost"
            onPress={() => {
              setStep('email');
              setError('');
            }}
            size="sm"
            style={{ marginTop: spacing.sm }}
          />
        </View>
      ) : (
        <View>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: colors.successSoft,
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
              marginBottom: spacing.md,
            }}
          >
            <Feather name="check-circle" size={36} color={colors.success} />
          </View>

          <Text
            variant="h3"
            align="center"
            style={{ marginBottom: spacing.xs }}
          >
            {t('auth.forgot_password.success_title', {
              defaultValue: 'Password reset',
            })}
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            align="center"
            style={{ marginBottom: spacing.lg }}
          >
            {t('auth.forgot_password.success_subtitle', {
              defaultValue:
                'Your password has been updated. You can now sign in with your new password.',
            })}
          </Text>

          <Button
            label={t('auth.forgot_password.back_to_sign_in', {
              defaultValue: 'Back to sign in',
            })}
            onPress={onClose}
            size="lg"
            fullWidth
          />
        </View>
      )}
    </Modal>
  );
};

export default ForgotPasswordSheet;