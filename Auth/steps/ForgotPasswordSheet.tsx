// src/components/Auth/steps/ForgotPasswordSheet.tsx
import React, { useEffect, useRef, useState } from 'react';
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

import { useTheme } from '../../Customer/src/theme';
import { Text, Button, Input } from '../../Customer/src/ui';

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
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // ── Track keyboard height ────────────────────────────────
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: KeyboardEvent) => {
      // Ignore tiny heights — some Android keyboards fire with 0
      if (e.endCoordinates.height > 100) {
        setKeyboardHeight(e.endCoordinates.height);
      }
    };
    const onHide = () => setKeyboardHeight(0);

    const s = Keyboard.addListener(showEvent, onShow);
    const h = Keyboard.addListener(hideEvent, onHide);
    return () => {
      s.remove();
      h.remove();
    };
  }, []);

  // Reset on open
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

  // ── Send code ────────────────────────────────────────────
  const handleSendCode = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setSending(true);
    try {
      // TODO: POST /auth/forgot-password
      await new Promise((r) => setTimeout(r, 700));
      Keyboard.dismiss();
      setStep('code');
    } catch {
      setError('Could not send reset code. Try again.');
    } finally {
      setSending(false);
    }
  };

  // ── Reset password ───────────────────────────────────────
  const handleResetPassword = async () => {
    if (code.trim().length < 4) {
      setError('Enter the 4-digit code we sent you');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setError('');
    setResetting(true);
    try {
      // TODO: POST /auth/reset-password
      await new Promise((r) => setTimeout(r, 700));
      Keyboard.dismiss();
      setStep('success');
    } catch {
      setError('Invalid or expired code. Try again.');
    } finally {
      setResetting(false);
    }
  };

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  // The sheet needs to sit ABOVE the keyboard + safe area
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
        {/* Backdrop */}
        <Pressable
          onPress={close}
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: 'rgba(0,0,0,0.4)',
          }}
        />

        {/* Sheet — marginBottom pushes it above keyboard */}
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
          {/* Handle */}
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

          {/* ── Step 1: Email ──────────────────────── */}
          {step === 'email' && (
            <>
              <View
                style={{ alignItems: 'center', marginBottom: spacing.md }}
              >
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
                Forgot password?
              </Text>
              <Text
                variant="bodySmall"
                color="textSecondary"
                align="center"
                style={{ marginBottom: spacing.lg }}
              >
                Enter your email and we'll send you a code to reset it.
              </Text>

              <Input
                label="Email"
                placeholder="you@example.com"
                leftIcon="mail"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  setError('');
                }}
                error={error}
                containerStyle={{ marginBottom: spacing.md }}
              />

              <Button
                label={sending ? 'Sending…' : 'Send reset code'}
                onPress={handleSendCode}
                disabled={sending}
                loading={sending}
                size="md"
              />
              <Button
                label="Cancel"
                variant="ghost"
                onPress={close}
                size="sm"
                style={{ marginTop: spacing.sm }}
              />
            </>
          )}

          {/* ── Step 2: Code + new password ────────── */}
          {step === 'code' && (
            <>
              <View
                style={{ alignItems: 'center', marginBottom: spacing.md }}
              >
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
                Check your email
              </Text>
              <Text
                variant="bodySmall"
                color="textSecondary"
                align="center"
                style={{ marginBottom: spacing.lg }}
              >
                We sent a 4-digit code to{' '}
                <Text
                  variant="bodySmall"
                  style={{ fontWeight: '600', color: colors.textPrimary }}
                >
                  {email}
                </Text>
              </Text>

              <Input
                label="Reset code"
                placeholder="Enter 4-digit code"
                leftIcon="hash"
                keyboardType="numeric"
                maxLength={4}
                value={code}
                onChangeText={(t) => {
                  setCode(t.replace(/[^0-9]/g, ''));
                  setError('');
                }}
                containerStyle={{ marginBottom: spacing.md }}
              />

              <Input
                label="New password"
                placeholder="At least 8 characters"
                leftIcon="lock"
                secureTextEntry={!showPassword}
                value={newPassword}
                onChangeText={(t) => {
                  setNewPassword(t);
                  setError('');
                }}
                rightIcon={
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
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
                label={resetting ? 'Resetting…' : 'Reset password'}
                onPress={handleResetPassword}
                disabled={resetting}
                loading={resetting}
                size="md"
              />
              <Button
                label="Back"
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

          {/* ── Step 3: Success ────────────────────── */}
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
                Password reset
              </Text>
              <Text
                variant="bodySmall"
                color="textSecondary"
                align="center"
                style={{ marginBottom: spacing.lg }}
              >
                Your password has been updated. You can now sign in with your
                new password.
              </Text>

              <Button label="Back to sign in" onPress={close} size="md" />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default ForgotPasswordSheet;