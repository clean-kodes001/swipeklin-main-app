// Customer/src/components/Profile/EditProfileOtpScreen.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { Text, Button, Screen, AppBar } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { secureProfileEdit } from '../../state/actions/profile/secureProfileEdit';
import { processError } from '../../lib/feedback/processError';
import { showToast } from '../../lib/feedback/showToast';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'EditProfileOtp'>;
type Route = RouteProp<ProfileStackParamList, 'EditProfileOtp'>;

const CELL_COUNT = 4;
const RESEND_SECONDS = 120;

export default function EditProfileOtpScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const user = useSelector((s: RootState) => s.user.user);
  const pendingData: any = (route.params as any)?.pendingData ?? {};
  const pendingAvatarUri: string | undefined = pendingData.avatarUri;

  const [digits, setDigits] = useState<string[]>(Array(CELL_COUNT).fill(''));
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const inputsRef = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    const id = setTimeout(() => inputsRef.current[0]?.focus(), 300);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  /**
   * Same flat payload as the send request, with `otp` appended on verify.
   * `avatar` is only attached on verify (not on send/resend).
   */
  const buildFormData = useCallback(
    (otp?: string) => {
      const fd = new FormData();
      const flat = pendingData.flat ?? {};
      Object.entries(flat).forEach(([k, v]) => fd.append(k, v as any));

      if (otp && pendingAvatarUri) {
        const filename = pendingAvatarUri.split('/').pop() ?? 'avatar.jpg';
        const ext =
          /\.(\w+)$/.exec(filename)?.[1]?.toLowerCase() ?? 'jpg';
        fd.append('avatar', {
          uri: pendingAvatarUri,
          name: filename,
          type: `image/${ext}`,
        } as any);
      }

      if (otp) fd.append('otp', otp);
      return fd;
    },
    [pendingData, pendingAvatarUri],
  );

  const verify = useCallback(
    async (otp: string) => {
      if (otp.length !== CELL_COUNT || submitting) return;
      setSubmitting(true);
      try {
        await dispatch(
          secureProfileEdit({
            data: buildFormData(otp),
            navigation,
            resending: false,
          }),
        ).unwrap();
        showToast({ type: 1, message: 'Profile updated' });
      } catch (err: any) {
        processError(err);
        setDigits(Array(CELL_COUNT).fill(''));
        setTimeout(() => inputsRef.current[0]?.focus(), 50);
      } finally {
        setSubmitting(false);
      }
    },
    [dispatch, buildFormData, navigation, submitting],
  );

  const resend = useCallback(async () => {
    if (secondsLeft > 0 || resending) return;
    setResending(true);
    try {
      await dispatch(
        secureProfileEdit({
          data: buildFormData(), // no otp, no avatar
          navigation,
          resending: true,
        }),
      ).unwrap();
      showToast({ type: 1, message: 'A new code was sent' });
      setSecondsLeft(RESEND_SECONDS);
      setDigits(Array(CELL_COUNT).fill(''));
      inputsRef.current[0]?.focus();
    } catch (err: any) {
      processError(err);
    } finally {
      setResending(false);
    }
  }, [secondsLeft, resending, dispatch, buildFormData, navigation]);

  const handleChange = (text: string, index: number) => {
    const digitsOnly = text.replace(/[^0-9]/g, '');

    if (digitsOnly.length > 1) {
      const next = Array(CELL_COUNT).fill('');
      digitsOnly
        .slice(0, CELL_COUNT)
        .split('')
        .forEach((c, i) => (next[i] = c));
      setDigits(next);
      const lastIndex = Math.min(digitsOnly.length, CELL_COUNT) - 1;
      inputsRef.current[lastIndex]?.focus();
      const joined = next.join('');
      if (joined.length === CELL_COUNT) verify(joined);
      return;
    }

    const next = [...digits];
    next[index] = digitsOnly;
    setDigits(next);

    if (digitsOnly && index < CELL_COUNT - 1) {
      inputsRef.current[index + 1]?.focus();
    }

    const joined = next.join('');
    if (joined.length === CELL_COUNT) {
      inputsRef.current[index]?.blur();
      verify(joined);
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputsRef.current[index - 1]?.focus();
    }
  };

  const maskedEmail = user?.email
    ? `${user.email.slice(0, 4)}.....${user.email.slice(-9)}`
    : '—';

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.edit')}
          onBack={() => navigation.goBack()}
        />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={{
            flex: 1,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xl,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: 24,
              fontWeight: '600',
              marginBottom: 12,
              textAlign: 'center',
            }}
          >
            {t('onboarding.otp_heading', { defaultValue: 'Enter the code' })}
          </Text>

          <Text
            style={{
              fontSize: 14,
              textAlign: 'center',
              color: colors.textSecondary,
              marginBottom: 24,
            }}
          >
            {t('onboarding.otp_instruction', {
              defaultValue: 'We sent a 4-digit code to',
            })}{' '}
            <Text style={{ fontWeight: '600' }}>{maskedEmail}</Text>.
          </Text>

          <View
            style={{
              flexDirection: 'row',
              gap: 10,
              justifyContent: 'center',
              marginBottom: 20,
            }}
          >
            {digits.map((digit, i) => (
              <Pressable
                key={i}
                onPress={() => inputsRef.current[i]?.focus()}
              >
                <TextInput
                  ref={(el) => {
                    inputsRef.current[i] = el;
                  }}
                  value={digit}
                  onChangeText={(text) => handleChange(text, i)}
                  onKeyPress={(e) => handleKeyPress(e, i)}
                  onFocus={() => setFocusedIndex(i)}
                  onBlur={() =>
                    setFocusedIndex((cur) => (cur === i ? -1 : cur))
                  }
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  maxLength={CELL_COUNT}
                  editable={!submitting}
                  style={{
                    width: 52,
                    height: 52,
                    textAlign: 'center',
                    fontSize: 22,
                    fontWeight: '600',
                    borderWidth: 1.5,
                    borderRadius: radius.md ?? 8,
                    borderColor:
                      focusedIndex === i
                        ? colors.primary
                        : colors.border,
                    backgroundColor: colors.surface,
                    color: colors.textPrimary,
                    paddingVertical: 0,
                  }}
                />
              </Pressable>
            ))}
          </View>

          <Text
            style={{
              fontSize: 13,
              color: colors.textMuted,
              marginBottom: spacing.lg,
              minHeight: 18,
            }}
          >
            {secondsLeft > 0 ? `Resend in ${mm}:${ss}` : ' '}
          </Text>

          <Text style={{ fontSize: 14, textAlign: 'center' }}>
            {t('onboarding.otp_did_not_receive', {
              defaultValue: "Didn't receive the code?",
            })}{' '}
            <Text
              onPress={resend}
              style={{
                fontWeight: '600',
                color:
                  secondsLeft > 0 || resending
                    ? colors.textMuted
                    : colors.primary,
              }}
            >
              {t('onboarding.otp_resend_link', { defaultValue: 'Resend' })}
            </Text>
          </Text>

          <Button
            label={
              submitting
                ? t('common.verifying', { defaultValue: 'Verifying…' })
                : t('common.verify', { defaultValue: 'Verify' })
            }
            onPress={() => verify(digits.join(''))}
            disabled={digits.join('').length !== CELL_COUNT || submitting}
            loading={submitting}
            size="lg"
            style={{ marginTop: spacing.xl, width: '100%' }}
          />

          <Button
            label={t('common.back', { defaultValue: 'Back' })}
            variant="ghost"
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ marginTop: spacing.sm, width: '100%' }}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}