// src/components/Auth/steps/CreateOptionsStep.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  BackHandler,
  Platform,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Entypo, Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { Text, Screen, Divider } from '@ui';
import { useTheme } from '@theme';

import { useAppTranslation } from '../../Customer/src/i18n';
import { AuthStackParamList } from '../AuthNavigator';
import { AppDispatch } from '../../Customer/src/state/store';
import { RootState } from '../../Customer/src/state/slices/rootReducer';
import { googleLoginAction } from '../../Customer/src/state/actions/onboarding/googleLogin';
import { appleLoginAction } from '../../Customer/src/state/actions/onboarding/appleLogin';
import { processError } from '../../Customer/src/lib/feedback/processError';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'CreateOptions'>;
type Role = 'customer' | 'cleaner';
type Step = 'role' | 'method';

const CreateOptionsStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [step, setStep] = useState<Step>('role');
  const [role, setRole] = useState<Role>('customer');
  const pending = useSelector((s: RootState) => s.user.pending);

  useEffect(() => {
    const onBackPress = () => {
      if (step === 'method') {
        setStep('role');
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [step]);

  const goToMethod = (pickedRole: Role) => {
    setRole(pickedRole);
    setStep('method');
  };

  const handleBack = () => {
    if (step === 'method') setStep('role');
    else navigation.goBack();
  };

  const continueWithEmail = () => {
    navigation.navigate('SignupEmail', { role } as any);
  };

  const continueWithSocial = async (provider: 'google' | 'apple') => {
    try {
      if (provider === 'google') {
        await dispatch(googleLoginAction()).unwrap();
      } else {
        if (Platform.OS !== 'ios') {
          Alert.alert(
            t('auth.create_options.apple_ios_only_title', {
              defaultValue: 'iOS only',
            }),
            t('auth.create_options.apple_ios_only_body', {
              defaultValue: 'Apple Sign-In is only available on iOS.',
            }),
          );
          return;
        }
        await dispatch(appleLoginAction()).unwrap();
      }
    } catch (error: any) {
      if (
        error?.message !== 'Google sign-in cancelled' &&
        error?.code !== 'ERR_CANCELED'
      ) {
        processError(error);
      }
    }
  };

  return (
    <Screen scroll padded>
      <TouchableOpacity
        onPress={handleBack}
        style={{ marginTop: spacing.md, width: 40 }}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Feather name="chevron-left" size={26} color={colors.textPrimary} />
      </TouchableOpacity>

      {step === 'role' && (
        <>
          <Text
            variant="h1"
            style={{
              marginTop: spacing.lg,
              marginBottom: spacing.xs,
              textAlign: 'center',
            }}
          >
            {t('auth.create_options.role_title', {
              defaultValue: 'How will you use SwipeKlin?',
            })}
          </Text>
          <Text
            variant="body"
            color="textSecondary"
            style={{
              marginBottom: spacing.xl,
              textAlign: 'center',
              marginTop: 15,
            }}
          >
            {t('auth.create_options.role_subtitle', {
              defaultValue: "Choose how you'd like to get started.",
            })}
          </Text>

          <RoleCard
            active={role === 'customer'}
            onPress={() => goToMethod('customer')}
            icon="home"
            title={t('auth.create_options.role_user_title', {
              defaultValue: 'User',
            })}
            subtitle={t('auth.create_options.role_user_subtitle', {
              defaultValue: 'Book a cleaner for your home',
            })}
            description={t('auth.create_options.role_user_description', {
              defaultValue:
                'Find, schedule, and manage your clean in just a few taps.',
            })}
          />

          <View style={{ height: spacing.md }} />

          <RoleCard
            active={role === 'cleaner'}
            onPress={() => goToMethod('cleaner')}
            icon="bucket"
            title={t('auth.create_options.role_cleaner_title', {
              defaultValue: 'Cleaner',
            })}
            subtitle={t('auth.create_options.role_cleaner_subtitle', {
              defaultValue: 'Provide cleaning service',
            })}
            description={t('auth.create_options.role_cleaner_description', {
              defaultValue:
                'Choose your availability, accept opportunities, and manage your work, and get paid in the app',
            })}
          />
        </>
      )}

      {step === 'method' && (
        <>
          <View style={{ marginTop: spacing.lg, marginBottom: spacing.xl }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                marginBottom: spacing.md,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: `${colors.primary}14`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Feather
                  name={role === 'cleaner' ? 'briefcase' : 'home'}
                  size={16}
                  color={colors.primary}
                />
              </View>
              <View>
                <Text
                  variant="caption"
                  color="textMuted"
                  style={{ fontSize: 14 }}
                >
                  {t('auth.create_options.signing_up_as', {
                    defaultValue: 'Signing up as',
                  })}
                </Text>
                <Text variant="h2" style={{ fontSize: 21 }}>
                  {role === 'cleaner'
                    ? t('auth.create_options.role_cleaner_title', {
                        defaultValue: 'Cleaner',
                      })
                    : t('auth.create_options.role_user_title', {
                        defaultValue: 'User',
                      })}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setStep('role')}
                style={{ marginLeft: 'auto' }}
                hitSlop={8}
              >
                <Text variant="h2" color="primary" style={{ fontSize: 14 }}>
                  {t('common.change', { defaultValue: 'Change' })}
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              variant="h1"
              style={{
                marginBottom: spacing.xs,
                marginTop: '8%',
                fontSize: 31,
              }}
            >
              {t('auth.create_options.title', {
                defaultValue: 'Create your account',
              })}
            </Text>
            <Text variant="body" color="textSecondary" style={{ fontSize: 16 }}>
              {t('auth.create_options.method_subtitle', {
                defaultValue:
                  "Choose how you'd like to create your SwipeKlin account.",
              })}
            </Text>
          </View>

          <View style={{ marginTop: 50 }} />

          <MethodButton
            label={t('auth.create_options.with_email', {
              defaultValue: 'Continue with Email',
            })}
            leftIcon={<Feather name="mail" size={20} color={colors.primary} />}
            rightIcon={
              <Feather name="chevron-right" size={20} color={colors.primary} />
            }
            variant="filled"
            onPress={continueWithEmail}
            disabled={pending}
          />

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

          <MethodButton
            label={t('auth.create_options.with_google', {
              defaultValue: 'Continue with Google',
            })}
            leftIcon={
              <Image
                source={require('../../assets/images/google-icon.png')}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            }
            rightIcon={
              <Feather
                name="chevron-right"
                size={20}
                color={colors.textMuted}
              />
            }
            onPress={() => continueWithSocial('google')}
            disabled={pending}
          />

          <View style={{ height: spacing.sm }} />

          <MethodButton
            label={t('auth.create_options.with_apple', {
              defaultValue: 'Continue with Apple',
            })}
            leftIcon={
              <Image
                source={require('../../assets/images/apple-icon.png')}
                style={{ width: 20, height: 20 }}
                contentFit="contain"
              />
            }
            rightIcon={
              <Feather
                name="chevron-right"
                size={20}
                color={colors.textMuted}
              />
            }
            onPress={() => continueWithSocial('apple')}
            disabled={pending}
          />
        </>
      )}
    </Screen>
  );
};

const RoleCard: React.FC<{
  active: boolean;
  onPress: () => void;
  icon: any;
  title: string;
  subtitle: string;
  description: string;
}> = ({ active, onPress, icon, title, subtitle, description }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={{
        padding: spacing.md,
        borderRadius: radius.md ?? 14,
        borderWidth: active ? 1.5 : 1,
        borderColor: active ? colors.primary : colors.border,
        backgroundColor: active ? `${colors.primary}0F` : colors.surface,
        gap: spacing.sm,
      }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: active ? colors.primary : `${colors.primary}14`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Entypo
            name={icon}
            size={20}
            color={active ? '#FFFFFF' : colors.primary}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            variant="body"
            style={{
              fontSize: 16,
              fontWeight: '700',
              color: active ? colors.primary : colors.textPrimary,
            }}
          >
            {title}
          </Text>
          <Text
            variant="caption"
            color="textMuted"
            style={{ fontSize: 12, marginTop: 2 }}
          >
            {subtitle}
          </Text>
        </View>
        <Feather
          name="chevron-right"
          size={20}
          color={active ? colors.primary : colors.textMuted}
        />
      </View>
      <Text
        variant="caption"
        color="textSecondary"
        style={{ fontSize: 12, lineHeight: 18, marginLeft: 52 }}
      >
        {description}
      </Text>
    </TouchableOpacity>
  );
};

const MethodButton: React.FC<{
  label: string;
  leftIcon: React.ReactNode;
  rightIcon?: React.ReactNode;
  onPress: () => void;
  variant?: 'outline' | 'filled';
  disabled?: boolean;
}> = ({
  label,
  leftIcon,
  rightIcon,
  onPress,
  variant = 'outline',
  disabled,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const isFilled = variant === 'filled';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: 52,
        borderRadius: radius.md ?? 12,
        borderWidth: isFilled ? 0 : 1.5,
        borderColor: colors.border,
        backgroundColor: isFilled ? `${colors.primary}15` : 'transparent',
        paddingHorizontal: spacing.lg,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <View style={{ width: 20 }} />
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
        }}
      >
        {leftIcon}
        <Text
          variant="h1"
          style={{
            fontSize: 16,
            color: isFilled ? colors.primary : colors.textPrimary,
          }}
        >
          {label}
        </Text>
      </View>
      <View style={{ width: 20, alignItems: 'flex-end' }}>{rightIcon}</View>
    </TouchableOpacity>
  );
};

export default CreateOptionsStep;