// src/components/Auth/steps/LoginStep.tsx
import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '../../Customer/src/theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Input, Screen, Divider } from '../../Customer/src/ui';
import type { AuthStackParamList } from '../../Customer/src/navigation/types';
import ForgotPasswordSheet from './ForgotPasswordSheet';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

interface LoginStepProps {
  onComplete: () => void;
}

const LoginStep: React.FC<LoginStepProps> = ({ onComplete }) => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const canSubmit = !!email.trim() && !!password;

  return (
    <Screen scroll padded keyboardAvoiding>
      {/* Logo */}
      <View
        style={{
          alignItems: 'flex-start',
          marginTop: spacing.lg,
          marginBottom: spacing.lg,
        }}
      >
        <Image
          source={require('../../assets/images/logo-white.png')}
          style={{ width: 150, height: 80 }}
          contentFit="contain"
        />
      </View>

      {/* Header */}
      <Text variant="h1" style={{ marginBottom: spacing.xs }}>
        {t('auth.login.title')}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        style={{ marginBottom: spacing.xl }}
      >
        {t('auth.login.subtitle')}
      </Text>

      {/* Email */}
      <Input
        label={t('auth.login.email_label')}
        placeholder={t('auth.login.email_placeholder')}
        leftIcon="mail"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        containerStyle={{ marginBottom: spacing.md }}
      />

      {/* Password with show/hide */}
      <View style={{ marginBottom: spacing.xs }}>
        <Input
          label={t('auth.login.password_label')}
          placeholder={t('auth.login.password_placeholder')}
          leftIcon="lock"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
          rightIcon={
            <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
              <Feather
                name={showPassword ? 'eye-off' : 'eye'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          }
          containerStyle={{}}
        />
      </View>

      {/* Forgot password — right-aligned, above button */}
      <TouchableOpacity
        onPress={() => setForgotOpen(true)}
        style={{ alignSelf: 'flex-end', marginBottom: spacing.lg }}
        hitSlop={8}
      >
        <Text
          variant="bodySmall"
          color="primary"
          style={{ fontSize: 13, fontWeight: '600' }}
        >
          {t('auth.login.forgot_password')}
        </Text>
      </TouchableOpacity>

      {/* Sign in */}
      <Button
        label={t('auth.login.sign_in')}
        onPress={onComplete}
        disabled={!canSubmit}
        size="lg"
      />

      {/* Divider */}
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
          {t('common.or')}
        </Text>
        <View style={{ flex: 1 }}>
          <Divider />
        </View>
      </View>

      {/* Social — borderless, matches CreateOptions style */}
      <SocialButton
        label={t('auth.login.sign_in_google')}
        icon={require('../../assets/images/google-icon.png')}
      />
      <View style={{ height: spacing.sm }} />
      <SocialButton
        label={t('auth.login.sign_in_apple')}
        icon={require('../../assets/images/apple-icon.png')}
      />

      {/* Sign up link */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          marginTop: spacing.xl,
          marginBottom: spacing.xl,
        }}
      >
        <Text variant="bodySmall" color="textSecondary">
          {t('auth.login.no_account')}{' '}
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('CreateOptions')}>
          <Text
            variant="bodySmall"
            color="primary"
            style={{ fontWeight: '600' }}
          >
            {t('auth.login.sign_up_link')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Forgot password sheet */}
      <ForgotPasswordSheet
        visible={forgotOpen}
        onClose={() => setForgotOpen(false)}
        initialEmail={email}
      />
    </Screen>
  );
};

// ── Social button — borderless style ─────────────────────
const SocialButton: React.FC<{ label: string; icon: any }> = ({
  label,
  icon,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <TouchableOpacity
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