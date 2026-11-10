// Cleaner/screens/Profile/EditProfileOtp.tsx
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';

import {Screen, Text, Head} from '../../ui';
import {useTheme} from '@theme';
import {secureProfileEdit} from '../../store/actions/profile/secureProfileEdit';

const CELL_COUNT = 4;
const RESEND_SECONDS = 120;

// d••••n@gmail.com  →  first 2 + dots + last 2 of the local part + domain
const maskEmail = (email?: string | null): string => {
  if (!email || !email.includes('@')) return 'your email';
  const [local, domain] = email.split('@');
  if (local.length <= 4) {
    return `${local[0] ?? ''}•••@${domain}`;
  }
  return `${local.slice(0, 2)}••••${local.slice(-2)}@${domain}`;
};

const EditProfileOtp: React.FC = () => {
  const {t} = useTranslation();
  const {theme} = useTheme();
  const {colors, spacing, radius} = theme;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const {data} = route.params ?? {};
  const dispatch = useDispatch<any>();
  const {user} = useSelector((s: any) => s.user);

  const [digits, setDigits] = useState<string[]>(
    Array(CELL_COUNT).fill(''),
  );
  const [remaining, setRemaining] = useState(RESEND_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refs = useRef<TextInput[]>([]);
  const code = digits.join('');

  // Timer
  useEffect(() => {
    if (remaining <= 0) return;
    const id = setInterval(() => {
      setRemaining(r => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [remaining > 0]);

  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;
  const formatted = `${mm}:${String(ss).padStart(2, '0')}`;
  const canResend = remaining === 0;

  const buildFormData = useCallback(
    (otp?: string) => {
      const formData = new FormData();
      formData.append('first_name', user.first_name);
      formData.append('last_name', user.last_name);
      formData.append('other_name', user.other_name);
      formData.append('dob', user.dob);
      formData.append('gender_id', String(user?.gender_id ?? 0));
      formData.append('distance', user?.distance || '');
      formData.append('phone', data?.phone ?? '');
      formData.append('email', data?.email ?? '');
      formData.append(
        'postal_code',
        data?.postal_code ? data.postal_code.replace(/\s+/g, '') : '',
      );
      formData.append('address', data?.address ?? '');
      formData.append('country_id', String(data?.country?.id ?? ''));
      formData.append('state_id', String(data?.state?.id ?? ''));
      formData.append('city_id', String(data?.city?.id ?? ''));
      if (otp) formData.append('otp', otp);
      return formData;
    },
    [data, user],
  );

  const handleVerify = async () => {
    if (code.length !== CELL_COUNT || submitting) return;
    Keyboard.dismiss();
    setError(null);
    setSubmitting(true);
    try {
      await dispatch(
        secureProfileEdit({
          data: buildFormData(code),
          navigation,
          resending: false,
        }),
      ).unwrap();
      // Success → the reducer updates the user, the caller navigated here for
      // a secure edit; go back to the profile.
      navigation.goBack();
    } catch (err: any) {
      setError(
        err?.message ??
          t('auth.verify_otp.invalid_code', {
            defaultValue: 'That code is incorrect or expired. Try again.',
          }),
      );
      setDigits(Array(CELL_COUNT).fill(''));
      setTimeout(() => refs.current[0]?.focus(), 50);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!canResend || resending) return;
    Keyboard.dismiss();
    setError(null);
    setResending(true);
    try {
      await dispatch(
        secureProfileEdit({
          data: buildFormData(),
          navigation,
          resending: true,
        }),
      ).unwrap();
      setRemaining(RESEND_SECONDS);
      setDigits(Array(CELL_COUNT).fill(''));
      setTimeout(() => refs.current[0]?.focus(), 50);
    } catch (err: any) {
      setError(
        err?.message ??
          t('auth.verify_otp.resend_failed', {
            defaultValue: 'Could not resend the code. Try again.',
          }),
      );
    } finally {
      setResending(false);
    }
  };

  const handleChange = (text: string, i: number) => {
    const clean = text.replace(/\D/g, '');

    // Handle paste: if the user pasted the whole code into any cell
    if (clean.length > 1) {
      const pasted = clean.slice(0, CELL_COUNT).split('');
      const next = [...digits];
      pasted.forEach((ch, idx) => {
        if (i + idx < CELL_COUNT) next[i + idx] = ch;
      });
      setDigits(next);
      const lastIndex = Math.min(i + pasted.length, CELL_COUNT - 1);
      refs.current[lastIndex]?.focus();
      return;
    }

    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < CELL_COUNT - 1) refs.current[i + 1]?.focus();
    if (!clean && i > 0) refs.current[i - 1]?.focus();
  };

  const handleKeyPress = (e: any, i: number) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
      const next = [...digits];
      next[i - 1] = '';
      setDigits(next);
    }
  };

  const emailToShow = data?.email ?? user?.email;
  const cellFilled = digits.filter(d => d).length;

  return (
    <Screen padded scroll keyboardAvoiding>
      <Head navigation={navigation} />

      {/* Header block */}
      <View style={{marginTop: spacing.md, marginBottom: spacing.lg}}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 14,
          }}>
          <Feather name="shield" size={20} color={colors.primary} />
        </View>

        <Text variant="h2" weight="semibold" style={{fontSize: 22}}>
          {t('onboarding.otp_heading', {defaultValue: 'Enter code'})}
        </Text>
        <Text
          variant="bodySmall"
          color="textSecondary"
          style={{marginTop: 6, lineHeight: 20, fontSize: 13}}>
          {t('onboarding.otp_instruction', {
            defaultValue: 'Enter the 4-digit code sent to',
          })}{' '}
          <Text variant="bodySmall" weight="semibold" color="textPrimary">
            {maskEmail(emailToShow)}
          </Text>
        </Text>
      </View>

      {/* Error banner */}
      {error ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            padding: 12,
            borderRadius: radius.md,
            backgroundColor: colors.dangerSoft,
            marginBottom: spacing.md,
          }}>
          <Feather name="alert-circle" size={16} color={colors.danger} />
          <Text
            variant="bodySmall"
            color="danger"
            style={{flex: 1, lineHeight: 18}}>
            {error}
          </Text>
        </View>
      ) : null}

      {/* OTP cells */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          gap: 10,
          marginVertical: spacing.lg,
        }}>
        {digits.map((digit, i) => {
          const isFilled = !!digit;
          const isNextEmpty = !digit && cellFilled === i;
          return (
            <TextInput
              key={i}
              ref={el => {
                if (el) refs.current[i] = el;
              }}
              value={digit}
              onChangeText={text => handleChange(text, i)}
              onKeyPress={e => handleKeyPress(e, i)}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={i === 0 ? CELL_COUNT : 1}
              editable={!submitting}
              selectTextOnFocus
              style={{
                width: 56,
                height: 64,
                borderRadius: radius.md,
                borderWidth: 1.5,
                borderColor: isFilled
                  ? colors.primary
                  : isNextEmpty
                  ? colors.primary
                  : colors.border,
                backgroundColor: isFilled
                  ? colors.primarySoft
                  : colors.surface,
                textAlign: 'center',
                fontSize: 24,
                color: colors.textPrimary,
                fontFamily: theme.fonts.semibold,
              }}
            />
          );
        })}
      </View>

      {/* Countdown + Resend */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          marginBottom: spacing.xl,
        }}>
        {canResend ? (
          <TouchableOpacity
            onPress={handleResend}
            disabled={resending}
            activeOpacity={0.7}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingVertical: 6,
              paddingHorizontal: 10,
            }}>
            {resending ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Feather name="refresh-cw" size={13} color={colors.primary} />
            )}
            <Text variant="bodySmall" weight="semibold" color="primary">
              {t('otp.resend', {defaultValue: 'Resend code'})}
            </Text>
          </TouchableOpacity>
        ) : (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingVertical: 5,
              paddingHorizontal: 10,
              borderRadius: 20,
              backgroundColor: colors.surfaceMuted,
            }}>
            <Feather name="clock" size={12} color={colors.textMuted} />
            <Text variant="caption" color="textMuted">
              {t('otp.resend_in', {
                defaultValue: 'Resend in',
              })}{' '}
              <Text variant="caption" weight="semibold" color="textSecondary">
                {formatted}
              </Text>
            </Text>
          </View>
        )}
      </View>

      {/* Primary action */}
      <TouchableOpacity
        onPress={handleVerify}
        disabled={code.length !== CELL_COUNT || submitting}
        activeOpacity={0.85}
        style={{
          height: 52,
          borderRadius: radius.md,
          backgroundColor:
            code.length === CELL_COUNT && !submitting
              ? colors.primary
              : colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 9,
        }}>
        {submitting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Feather
              name="check"
              size={16}
              color={
                code.length === CELL_COUNT ? '#FFFFFF' : colors.textMuted
              }
            />
            <Text
              variant="body"
              weight="semibold"
              style={{
                color:
                  code.length === CELL_COUNT ? '#FFFFFF' : colors.textMuted,
                fontSize: 14.5,
              }}>
              {t('common.verify', {defaultValue: 'Verify & update'})}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <Pressable
        onPress={() => {
          Keyboard.dismiss();
          navigation.goBack();
        }}
        style={{alignSelf: 'center', marginTop: spacing.md}}>
        <Text variant="bodySmall" color="textMuted" weight="medium">
          {t('common.back', {defaultValue: 'Back'})}
        </Text>
      </Pressable>
    </Screen>
  );
};

export default EditProfileOtp;