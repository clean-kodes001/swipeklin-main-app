// Customer/src/components/Auth/steps/SignupEmailStep.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Linking,
  Platform,
  Alert,
  AppState,
  AppStateStatus,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import * as Device from 'expo-device';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useFocusEffect } from '@react-navigation/native';

import { Text, Button, Input, Checkbox, Screen, Divider } from '@ui';
import { useTheme } from '@theme';
import { HeaderWithStep } from './_shared';
import { AuthStackParamList } from '../AuthNavigator';
import { AppDispatch } from '../../Customer/src/state/store';
import { useAppTranslation } from '../../Customer/src/i18n';
import { RootState } from '../../Customer/src/state/slices/rootReducer';
import { register } from '../../Customer/src/state/actions/onboarding/register';
import { googleLoginAction } from '../../Customer/src/state/actions/onboarding/googleLogin';
import { appleLoginAction } from '../../Customer/src/state/actions/onboarding/appleLogin';
import { processError } from '../../Customer/src/lib/feedback/processError';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'SignupEmail'>;

const SOCIAL_TIMEOUT_MS = 60000;

const SignupEmailStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [email, setEmail] = useState('');
  const [referral, setReferral] = useState('');
  const [consent, setConsent] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'apple' | null>(
    null,
  );

  const pending = useSelector((s: RootState) => s.user.pending);
  const canContinue = email.trim().length > 0 && consent && !pending;

  console.log('REDUX pending',pending)

  // ── Reset stuck social-loading on app foreground ─────────────────
  // When the app backgrounds for Google/Apple auth and then returns (via
  // deep link), any social-loading state left behind by a hung promise must
  // be cleared — otherwise every button on the screen stays disabled.
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      const prev = appStateRef.current;
      // Transition INTO foreground — this is the return from the browser.
      if (prev.match(/inactive|background/) && next === 'active') {
        setSocialLoading(null);
      }
      appStateRef.current = next;
    });
    return () => sub.remove();
  }, []);

  // ── Reset stuck social-loading on focus ──────────────────────────
  // Belt-and-suspenders: if the user navigated away and came back, the
  // loading state has no business persisting.
  useFocusEffect(
    React.useCallback(() => {
      setSocialLoading(null);
    }, []),
  );

  // ── Email signup ─────────────────────────────────────────────────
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
        }),
      ).unwrap();

      if (result?.token && result?.user) {
        navigation.navigate('ProfileDetails', {
          signupData: { email: email.trim(), marketing },
        });
        return;
      }

      navigation.navigate('VerifyOtp', { email: email.trim(), marketing });
    } catch (error) {
      processError(error);
    }
  };

  // ── Google signup ────────────────────────────────────────────────
  const handleGoogle = async () => {
    if (socialLoading) return;
    setSocialLoading('google');

    // Safety net: if the thunk hangs (openBrowserAsync on Android can fail
    // to resolve when the app returns via deep link), don't leave the UI
    // permanently disabled.
    const timeoutId = setTimeout(() => {
      setSocialLoading((s) => (s === 'google' ? null : s));
    }, SOCIAL_TIMEOUT_MS);

    try {
      await dispatch(googleLoginAction()).unwrap();
    } catch (error: any) {
      if (
        error?.message !== 'Google sign-in cancelled' &&
        error?.code !== 'ERR_CANCELED'
      ) {
        processError(error);
      }
    } finally {
      clearTimeout(timeoutId);
      setSocialLoading((s) => (s === 'google' ? null : s));
    }
  };

  // ── Apple signup ─────────────────────────────────────────────────
  const handleApple = async () => {
    if (Platform.OS !== 'ios') {
      Alert.alert(
        t('auth.signup_email.apple_ios_only_title', {
          defaultValue: 'iOS only',
        }),
        t('auth.signup_email.apple_ios_only_body', {
          defaultValue: 'Apple Sign-In is only available on iOS.',
        }),
      );
      return;
    }
    if (socialLoading) return;

    setSocialLoading('apple');
    const timeoutId = setTimeout(() => {
      setSocialLoading((s) => (s === 'apple' ? null : s));
    }, SOCIAL_TIMEOUT_MS);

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
        }),
      ).unwrap();
    } catch (error: any) {
      if (error?.code === 'ERR_CANCELED') {
        return;
      }
      processError(error);
    } finally {
      clearTimeout(timeoutId);
      setSocialLoading((s) => (s === 'apple' ? null : s));
    }
  };

  const socialDisabled = !!socialLoading || pending;

  return (
    <Screen padded keyboardAvoiding scroll>
      <HeaderWithStep onBack={() => navigation.goBack()} active={1} />

      <Text variant="h1" style={{ marginBottom: 4, fontSize: 24 }}>
        {t('auth.signup_email.title', {
          defaultValue: 'Create your account',
        })}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        style={{ marginBottom: 16, fontSize: 13, lineHeight: 18 }}
      >
        {t('auth.signup_email.subtitle', {
          defaultValue:
            "We'll send a verification code to confirm your account.",
        })}
      </Text>

      <Input
        label={t('auth.signup_email.email_label', { defaultValue: 'Email' })}
        placeholder={t('auth.signup_email.email_placeholder', {
          defaultValue: 'Enter your email here',
        })}
        leftIcon="mail"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        containerStyle={{ marginBottom: 12 }}
        style={{ height: 48 }}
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
        containerStyle={{ marginBottom: 12 }}
        style={{ height: 48 }}
      />

      {/* ── Consent + marketing ── */}
      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <TouchableOpacity
            onPress={() => setConsent(!consent)}
            style={{ marginTop: 2, marginRight: spacing.sm }}
            hitSlop={6}
          >
            <Checkbox checked={consent} onChange={setConsent} label="" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text
              variant="body"
              style={{
                lineHeight: 18,
                fontSize: 12,
                color: colors.textSecondary,
              }}
            >
              {t('auth.signup_email.consent_prefix', {
                defaultValue: 'I agree to the',
              })}{' '}
              <Text
                variant="body"
                color="primary"
                style={{ fontSize: 12 }}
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
                variant="body"
                color="primary"
                style={{ fontSize: 12 }}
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
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <TouchableOpacity
            onPress={() => setMarketing(!marketing)}
            style={{ marginTop: 2, marginRight: spacing.sm }}
            hitSlop={6}
          >
            <Checkbox checked={marketing} onChange={setMarketing} label="" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text
              variant="body"
              style={{
                lineHeight: 18,
                fontSize: 12,
                color: colors.textSecondary,
              }}
            >
              {t('auth.signup_email.marketing_consent_short', {
                defaultValue:
                  'I agree to receive marketing emails and newsletters (optional).',
              })}
            </Text>
          </View>
        </View>
      </View>

      <Button
        label={t('auth.signup_email.send_code', {
          defaultValue: 'Send verification code',
        })}
        onPress={handleSendOtp}
        disabled={!canContinue}
        loading={pending}
        size="md"
        style={{ marginTop: 16 }}
      />

      {/* ── "or" divider ── */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginVertical: spacing.md,
        }}
      >
        <View style={{ flex: 1 }}>
          <Divider />
        </View>
        <Text
          variant="bodySmall"
          color="textMuted"
          style={{ marginHorizontal: spacing.md, fontSize: 11 }}
        >
          {t('common.or', { defaultValue: 'or' })}
        </Text>
        <View style={{ flex: 1 }}>
          <Divider />
        </View>
      </View>

      {/* ── Social signup — inline row ── */}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <SocialIcon
          onPress={handleGoogle}
          loading={socialLoading === 'google'}
          disabled={socialDisabled}
          icon={require('../../assets/images/google-icon.png')}
          label={t('auth.signup_email.continue_with_google', {
            defaultValue: 'Continue with Google',
          })}
        />
        <SocialIcon
          onPress={handleApple}
          loading={socialLoading === 'apple'}
          disabled={socialDisabled}
          icon={require('../../assets/images/apple-icon.png')}
          label={t('auth.signup_email.continue_with_apple', {
            defaultValue: 'Continue with Apple',
          })}
        />
      </View>

      {/* ── Sign-in link ── */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          marginTop: 16,
          marginBottom: 12,
        }}
      >
        <Text variant="bodySmall" color="textSecondary" style={{ fontSize: 12 }}>
          {t('auth.signup_email.have_account', {
            defaultValue: 'Already have an account?',
          })}{' '}
        </Text>
        <TouchableOpacity onPress={() => navigation.replace('Login')}>
          <Text
            variant="bodySmall"
            color="primary"
            style={{ fontWeight: '600', fontSize: 12 }}
          >
            {t('auth.signup_email.sign_in_link', { defaultValue: 'Sign in' })}
          </Text>
        </TouchableOpacity>
      </View>
    </Screen>
  );
};

const SocialIcon: React.FC<{
  icon: any;
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}> = ({ icon, label, onPress, loading, disabled }) => {
  const { theme } = useTheme();
  const { colors, radius } = theme;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={{
        flex: 1,
        height: 48,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 8,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {loading ? (
        <View style={{ width: 22, height: 22 }} />
      ) : (
        <Image
          source={icon}
          style={{ width: 20, height: 20 }}
          contentFit="contain"
        />
      )}
    </TouchableOpacity>
  );
};

export default SignupEmailStep;