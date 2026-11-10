// Cleaner/components/Auth/steps/SignupEmailStep.tsx
import React, { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import * as Device from 'expo-device';
import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button, Input, Checkbox, Divider } from '../../../ui';
import { useTheme } from '@theme';
import type { AuthStackParamList } from '../../../navigation/types';

import { HeaderWithStep } from './_shared';
import { register } from '../../../store/actions/onboarding/register';
import { processError } from '../../../lib/feedback/processError';

import { AppDispatch, RootState } from '../../../store/store';
import { getGoogleAuthUrl } from '../../../lib/auth/deepLink';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'SignupEmail'>;

const SignupEmailStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { spacing, colors } = theme;

  const [email, setEmail] = useState('');
  const [referral, setReferral] = useState('');
  const [consent, setConsent] = useState(true);
  const [marketing, setMarketing] = useState(false);

  const pending = useSelector((s: RootState) => s.user.pending);
  const canContinue = email.trim().length > 0 && consent && !pending;

  const handleSendOtp = async () => {
    try {
      const result = await dispatch(
        register({
          data: {
            email: email.trim(),
            referral_code: referral.trim() || undefined,
            consent,
            marketing,
            device_name: Device.deviceName ?? `${Platform.OS}-device`,
          },
        } as any),
      ).unwrap();

      if (result?.token && result?.user) {
        navigation.navigate('CreatePassword', {
          email: email.trim(),
          otp: '',
          marketing,
        });
        return;
      }
      navigation.navigate('VerifyOtp', { email: email.trim(), marketing });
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

  return (
    <Screen padded scroll keyboardAvoiding>
      <HeaderWithStep onBack={() => navigation.goBack()} active={1} />

      <Text variant="h1" style={{ marginBottom: spacing.sm }}>
        {t('auth.signup_email.title', {
          defaultValue: 'Create your account',
        })}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        style={{ marginBottom: spacing.xl }}
      >
        {t('auth.signup_email.subtitle', {
          defaultValue:
            "We'll send a verification code to confirm your account.",
        })}
      </Text>

      {/* ── Continue with Google ────────────────────────────────── */}
      <Button
        label={t('auth.login.sign_in_google', {
          defaultValue: 'Continue with Google',
        })}
        variant="outline"
        onPress={handleGoogle}
        fullWidth
        leftIcon={
          <Image
            source={require('../../../../assets/images/google-icon.png')}
            style={{ width: 20, height: 20 }}
            contentFit="contain"
          />
        }
      />

      {/* ── Divider ─────────────────────────────────────────────── */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginVertical: spacing.lg,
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

      <Input
        label={t('auth.signup_email.email_label', { defaultValue: 'Email' })}
        placeholder={t('auth.signup_email.email_placeholder', {
          defaultValue: 'Enter your email here',
        })}
        leftIcon="mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
      />

      <Input
        label={t('auth.signup_email.referral_label', {
          defaultValue: 'Referral code (optional)',
        })}
        placeholder={t('auth.signup_email.referral_placeholder', {
          defaultValue: 'Enter referral code',
        })}
        leftIcon="gift"
        autoCapitalize="characters"
        value={referral}
        onChangeText={setReferral}
      />

      <View style={{ gap: spacing.md, marginTop: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ marginTop: 2, marginRight: spacing.sm }}>
            <Checkbox checked={consent} onChange={setConsent} />
          </View>
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={{ flex: 1, lineHeight: 20 }}
          >
            {t('auth.signup_email.consent_prefix', {
              defaultValue: 'I agree to the',
            })}{' '}
            <Text
              variant="bodySmall"
              color="primary"
              weight="semibold"
              onPress={() =>
                Linking.openURL('https://swipeklin.com/pages/terms-of-use')
              }
            >
              {t('auth.signup_email.terms_link', {
                defaultValue: 'Terms of Use',
              })}
            </Text>{' '}
            {t('common.and', { defaultValue: 'and' })}{' '}
            <Text
              variant="bodySmall"
              color="primary"
              weight="semibold"
              onPress={() =>
                Linking.openURL('https://swipeklin.com/pages/privacy-policy')
              }
            >
              {t('auth.signup_email.privacy_link', {
                defaultValue: 'Privacy Policy',
              })}
            </Text>
            .
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ marginTop: 2, marginRight: spacing.sm }}>
            <Checkbox checked={marketing} onChange={setMarketing} />
          </View>
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={{ flex: 1, lineHeight: 20 }}
          >
            {t('auth.signup_email.marketing_consent', {
              defaultValue:
                'I agree to receive marketing emails and newsletters (optional).',
            })}
          </Text>
        </View>
      </View>

      <Button
        label={t('auth.signup_email.send_code', {
          defaultValue: 'Send verification code',
        })}
        onPress={handleSendOtp}
        disabled={!canContinue}
        loading={pending}
        size="lg"
        fullWidth
        style={{ marginTop: spacing.xl }}
      />
    </Screen>
  );
};

export default SignupEmailStep;