// Customer/src/components/Auth/steps/ForgotPasswordSheet.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Modal,
  Pressable,
  Keyboard,
  KeyboardEvent,
  Platform,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import * as Device from 'expo-device';

import { Text, Button, Input } from '@ui';
import { useTheme } from '@theme';

import { useAppTranslation } from '../../Customer/src/i18n';
import { AppDispatch } from '../../Customer/src/state/store';
import { forgotPasswordSendOtp } from '../../Customer/src/state/actions/onboarding/forgotPasswordSendOtp';
import { forgotPasswordReset } from '../../Customer/src/state/actions/onboarding/forgotPasswordReset';
import { processError } from '../../Customer/src/lib/feedback/processError';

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
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const onShow = (e: KeyboardEvent) => {
      if (e.endCoordinates.height > 100) {
        setKeyboardHeight(e.endCoordinates.height);
      }
    };
    const onHide = () => setKeyboardHeight(0);
    const s = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      onShow,
    );
    const h = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      onHide,
    );
    return () => {
      s.remove();
      h.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setStep('email');
      setEmail(initialEmail);
      setCode('');
      setNewPassword('');
      setShowPassword(false);
      setError('');
      setKeyboardHeight(0);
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
        }),
      ).unwrap();
      Keyboard.dismiss();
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
        }),
      ).unwrap();
      Keyboard.dismiss();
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

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  const keyboardOffset = Math.max(keyboardHeight, insets.bottom);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={close}
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'rgba(0,0,0,0.4)',
          }}
        />
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            paddingTop: spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            paddingHorizontal: spacing.md,
            marginBottom: keyboardOffset,
            maxHeight: '85%',
          }}
        >
          <View
            style={{
              width: 36,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.border,
              alignSelf: 'center',
              marginBottom: spacing.md,
            }}
          />

          {step === 'email' && (
            <>
              <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: `${colors.primary}1A`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name="lock" size={24} color={colors.primary} />
                </View>
              </View>

              <Text
                variant="h3"
                align="center"
                style={{ fontSize: 18, marginBottom: spacing.xs }}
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
                error={error}
                containerStyle={{ marginBottom: spacing.md }}
              />

              <Button
                label={
                  sending
                    ? t('auth.forgot_password.sending', {
                        defaultValue: 'Sending…',
                      })
                    : t('auth.forgot_password.send_code', {
                        defaultValue: 'Send reset code',
                      })
                }
                onPress={handleSendCode}
                disabled={sending}
                loading={sending}
                size="md"
              />
              <Button
                label={t('common.cancel', { defaultValue: 'Cancel' })}
                variant="ghost"
                onPress={close}
                size="sm"
                style={{ marginTop: spacing.sm }}
              />
            </>
          )}

          {step === 'code' && (
            <>
              <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: `${colors.primary}1A`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name="key" size={24} color={colors.primary} />
                </View>
              </View>

              <Text
                variant="h3"
                align="center"
                style={{ fontSize: 18, marginBottom: spacing.xs }}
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
                <Text
                  variant="bodySmall"
                  style={{ fontWeight: '600', color: colors.textPrimary }}
                >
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
                containerStyle={{ marginBottom: spacing.md }}
              />

              <Input
                label={t('auth.forgot_password.new_password_label', {
                  defaultValue: 'New password',
                })}
                placeholder={t('auth.forgot_password.new_password_placeholder', {
                  defaultValue: 'At least 8 characters',
                })}
                leftIcon="lock"
                secureTextEntry={!showPassword}
                value={newPassword}
                onChangeText={txt => {
                  setNewPassword(txt);
                  setError('');
                }}
                rightIcon={
                  <Pressable
                    onPress={() => setShowPassword(v => !v)}
                    hitSlop={8}
                  >
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </Pressable>
                }
                error={error}
                containerStyle={{ marginBottom: spacing.md }}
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
                size="md"
              />
              <Button
                label={t('common.back', { defaultValue: 'Back' })}
                variant="ghost"
                onPress={() => {
                  Keyboard.dismiss();
                  setStep('email');
                }}
                size="sm"
                style={{ marginTop: spacing.sm }}
              />
            </>
          )}

          {step === 'success' && (
            <>
              <View
                style={{
                  alignItems: 'center',
                  marginTop: spacing.md,
                  marginBottom: spacing.md,
                }}
              >
                <View
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    backgroundColor: '#10B98120',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name="check-circle" size={36} color="#10B981" />
                </View>
              </View>

              <Text
                variant="h3"
                align="center"
                style={{ fontSize: 18, marginBottom: spacing.xs }}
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
                onPress={close}
                size="md"
              />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default ForgotPasswordSheet;