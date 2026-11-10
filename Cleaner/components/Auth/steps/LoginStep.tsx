// Cleaner/components/Auth/steps/LoginStep.tsx
import React, { useState } from 'react';
import { View, TouchableOpacity, Platform, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import * as Device from 'expo-device';
import * as WebBrowser from 'expo-web-browser';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button, Input, Divider } from '@ui';
import { useTheme } from '@theme';
import type { AuthStackParamList } from '../../../navigation/types';

import ForgotPasswordSheet from './ForgotPasswordSheet';
import { login } from '../../../store/actions/onboarding/login';
import { appleLoginAction } from '../../../store/actions/onboarding/appleLogin';
import { processError } from '../../../lib/feedback/processError';
import { AppDispatch, RootState } from '../../../store/store';
import { getGoogleAuthUrl } from '../../../lib/auth/deepLink';

// Re-use the customer-side LanguageToggle (adjust the relative path
// if you move it into the cleaner tree).
import LanguageToggle from '../../../../Customer/src/components/Shared/LanguageToggle';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

const LoginStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, radius } = theme;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const pending = useSelector((s: RootState) => s.user.pending);
  const canSubmit = !!email.trim() && !!password && !pending;

  const handleLogin = async () => {
    if (!canSubmit) return;
    try {
      const deviceName = Device.deviceName ?? `${Platform.OS}-device`;
      const result = await dispatch(
        (login as unknown as (payload: {
          data: { username: string; password: string; device_name: string };
        }) => ReturnType<typeof login>)({
          data: {
            username: email.trim(),
            password,
            device_name: deviceName,
          },
        }),
      ).unwrap();

      const user = (result as any)?.user ?? null;
      if (!user) {
        processError({
          message: t('auth.login.login_failed', {
            defaultValue: 'Login failed. Please try again.',
          }),
        });
      }
      // Success: RootNavigator flips to MainStack via role in user
    } catch (error) {
      processError(error);
    }
  };

  const handleGoogle = async () => {
    try {
      await WebBrowser.openBrowserAsync(getGoogleAuthUrl());
    } catch (error: any) {
      processError(error);
    }
  };

  const handleApple = async () => {
    if (Platform.OS !== 'ios') {
      Alert.alert(
        t('auth.login.apple_ios_only_title', { defaultValue: 'iOS only' }),
        t('auth.login.apple_ios_only_body', {
          defaultValue: 'Apple Sign-In is only available on iOS.',
        }),
      );
      return;
    }
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        throw new Error('No identityToken returned from Apple');
      }

      const fullName = credential.fullName
        ? `${credential.fullName.givenName ?? ''} ${
            credential.fullName.familyName ?? ''
          }`.trim() || undefined
        : undefined;

      await dispatch(
        appleLoginAction({
          identityToken: credential.identityToken,
          fullName,
          email: credential.email ?? undefined,
        } as never),
      ).unwrap();
    } catch (error: any) {
      if (error?.code === 'ERR_CANCELED') return;
      processError(error);
    }
  };

  return (
    <Screen scroll padded keyboardAvoiding>
      {/* ── Logo + language toggle row ── */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: spacing.lg,
          marginBottom: spacing.lg,
        }}
      >
        <Image
          source={require('../../../assets/media/logo/swipekin-logo.png')}
          style={{ width: 150, height: 80 }}
          contentFit="contain"
        />
        <LanguageToggle
          inactiveColor={colors.textMuted}
          activeColor={colors.primary}
          style={{
            backgroundColor: colors.surfaceMuted ?? '#F3F4F6',
            borderRadius: 18,
            padding: 3,
          }}
        />
      </View>

      {/* ── Headline ── */}
      <Text variant="h1" style={{ marginBottom: spacing.xs }}>
        {t('auth.login.title', { defaultValue: 'Sign in' })}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        style={{ marginBottom: spacing.xl }}
      >
        {t('auth.login.subtitle', {
          defaultValue: 'Welcome back. Sign in to continue.',
        })}
      </Text>

      {/* ── Fields ── */}
      <Input
        label={t('auth.login.email_label', { defaultValue: 'Email' })}
        placeholder={t('auth.login.email_placeholder', {
          defaultValue: 'you@example.com',
        })}
        leftIcon="mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        containerStyle={{ marginBottom: spacing.md }}
      />

      <Input
        label={t('auth.login.password_label', { defaultValue: 'Password' })}
        placeholder={t('auth.login.password_placeholder', {
          defaultValue: 'Enter your password',
        })}
        leftIcon="lock"
        secureTextEntry={!showPassword}
        value={password}
        onChangeText={setPassword}
        rightIcon={
          <TouchableOpacity
            onPress={() => setShowPassword((v) => !v)}  
            hitSlop={8}
          >
            <Feather
              name={showPassword ? 'eye-off' : 'eye'}
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        }
      />

      {/* ── Forgot password ── */}
      <TouchableOpacity
        onPress={() => setForgotOpen(true)}
        style={{ alignSelf: 'flex-end', marginVertical: spacing.lg }}
        hitSlop={8}
      >
        <Text
          variant="bodySmall"
          color="primary"
          style={{ fontSize: 13, fontWeight: '600' }}
        >
          {t('auth.login.forgot_password', { defaultValue: 'Forgot password?' })}
        </Text>
      </TouchableOpacity>

      {/* ── Primary action ── */}
      <Button
        label={t('auth.login.sign_in', { defaultValue: 'Sign in' })}
        onPress={handleLogin}
        disabled={!canSubmit}
        loading={pending}
        size="lg"
      />

      {/* ── Divider ── */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginVertical: spacing.xl,
        }}
      >
        <View style={{ flex: 1 }}>
          <Divider />
        </View>
        <Text
          variant="bodySmall"
          color="textMuted"
          style={{ marginHorizontal: spacing.md }}
        >
          {t('common.or', { defaultValue: 'or' })}
        </Text>
        <View style={{ flex: 1 }}>
          <Divider />
        </View>
      </View>

      {/* ── Social ── */}
      <SocialButton
        label={t('auth.login.sign_in_google', {
          defaultValue: 'Continue with Google',
        })}
        icon={require('../../../../assets/images/google-icon.png')}
        onPress={handleGoogle}
      />
      <View style={{ height: spacing.sm }} />
      {Platform.OS === 'ios' ? (
        <SocialButton
          label={t('auth.login.sign_in_apple', {
            defaultValue: 'Continue with Apple',
          })}
          icon={require('../../../../assets/images/apple-icon.png')}
          onPress={handleApple}
        />
      ) : null}

      {/* ── Footer link ── */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          marginTop: spacing.xl,
          marginBottom: spacing.xl,
        }}
      >
        <Text variant="bodySmall" color="textSecondary">
          {t('auth.login.no_account', {
            defaultValue: "Don't have an account?",
          })}{' '}
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('SignupEmail')}>
          <Text
            variant="bodySmall"
            color="primary"
            style={{ fontWeight: '600' }}
          >
            {t('auth.login.sign_up_link', { defaultValue: 'Sign up' })}
          </Text>
        </TouchableOpacity>
      </View>

      <ForgotPasswordSheet
        visible={forgotOpen}
        onClose={() => setForgotOpen(false)}
        initialEmail={email}
      />
    </Screen>
  );
};

/* ── Social button (matches customer-side) ── */

const SocialButton: React.FC<{
  label: string;
  icon: any;
  onPress: () => void;
}> = ({ label, icon, onPress }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 52,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: 'transparent',
        gap: spacing.sm,
      }}
    >
      <Image
        source={icon}
        style={{ width: 20, height: 20 }}
        contentFit="contain"
      />
      <Text variant="body" style={{ fontSize: 14, fontWeight: '500' }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export default LoginStep;