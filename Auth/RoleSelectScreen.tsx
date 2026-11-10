// /Auth/RoleSelectScreen.tsx
import React, { useRef } from 'react';
import { View, TouchableOpacity, Animated } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDispatch } from 'react-redux';

import { useTheme } from '@theme';
import { useAppTranslation } from '../Customer/src/i18n';
import { Text, Screen } from '@ui';
import {
  setIntendedRole,
  IntendedRole,
} from '../Customer/src/state/slices/authIntentSlice';

type Mode = 'signup' | 'login';

const RoleSelectScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { t } = useAppTranslation();

  const mode: Mode = route.params?.mode ?? 'signup';

  const go = (role: IntendedRole) => {
    dispatch(setIntendedRole(role));
    navigation.goBack();

    if (role === 'cleaner') {
      navigation.navigate('CleanerAuth', {
        screen: mode === 'signup' ? 'SignupEmail' : 'Login',
        params: { role: 'cleaner' },
      });
      return;
    }
    navigation.navigate('Auth', {
      screen: mode === 'signup' ? 'SignupEmail' : 'Login',
      params: { role: 'customer' },
    });
  };

  return (
    <Screen padded>
      <View style={{ flex: 1 }}>
        {/* ── Header: back + logo ── */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: spacing.md,
            height: 44,
          }}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{ width: 40 }}
          >
            <Feather
              name="chevron-left"
              size={26}
              color={colors.textPrimary}
            />
          </TouchableOpacity>
          <Image
            source={require('../assets/images/logo-white.png')}
            style={{ width: 120, height: 120 }}
            contentFit="contain"
            transition={150}
          />
          <View style={{ width: 40 }} />
        </View>

        {/* ── Headline ── */}
        <View style={{ marginTop: spacing.xl, marginBottom: spacing.xl }}>
          <Text
            variant="h1"
            style={{
              fontSize: 30,
              lineHeight: 36,
              letterSpacing: -0.6,
              marginBottom: spacing.sm,
            }}
          >
            {t('auth.role.headline', {
              defaultValue: 'How will you use the app?',
            })}
          </Text>
          <Text variant="body" color="textSecondary" style={{ lineHeight: 22 }}>
            {t('auth.role.subhead', {
              defaultValue: 'Pick the option that fits you best.',
            })}
          </Text>
        </View>

        {/* ── Cards ── */}
        <RoleCard
          onPress={() => go('customer')}
          image={require('../assets/images/3d-house-with-blue-roof-and-gray-door-green-cleaning-bucket-and-orange-broom-isolated-on-transparent-background-free-png-removebg-preview.png')}
          title={t('auth.role.customer', { defaultValue: 'User' })}
          subtitle={t('auth.role.customer_sub', {
            defaultValue: 'Book a cleaner for your home',
          })}
        />

        <View style={{ height: spacing.md }} />

        <RoleCard
          onPress={() => go('cleaner')}
          image={require('../assets/images/d-cartoon-cleaner-woman-mop-isolated-transparent-background-high-quality-render-cheerful-holding-image-features-400812209-removebg-preview (1).png')}
          title={t('auth.role.cleaner', { defaultValue: 'Cleaner' })}
          subtitle={t('auth.role.cleaner_sub', {
            defaultValue: 'Offer cleaning services and get paid',
          })}
        />

        {/* ── Bottom hint ── */}
        <View
          style={{
            marginTop: 'auto',
            alignItems: 'center',
            paddingBottom: spacing.lg,
          }}
        >
          <Text
            variant="caption"
            color="textMuted"
            style={{ fontSize: 12, textAlign: 'center' }}
          >
            {t('auth.role.hint', {
              defaultValue: 'You can switch roles later in settings.',
            })}
          </Text>
        </View>
      </View>
    </Screen>
  );
};

/* ───────────────────────── RoleCard ───────────────────────── */

const RoleCard: React.FC<{
  onPress: () => void;
  image: any;
  title: string;
  subtitle: string;
  accent?: boolean;
}> = ({ onPress, image, title, subtitle, accent }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();

  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        activeOpacity={0.9}
        style={{
          padding: spacing.lg,
          borderRadius: radius.lg ?? 20,
          borderWidth: 1,
          borderColor: accent ? colors.primary : colors.border,
          backgroundColor: accent ? `${colors.primary}0A` : colors.surface,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: accent ? 0.08 : 0.04,
          shadowRadius: 12,
          elevation: accent ? 3 : 1,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: spacing.md,
          }}
        >
          {/* Image thumbnail — round, tinted background */}
          <View
            style={{
              width: 68,
              height: 68,
              borderRadius: 100,
              backgroundColor: accent
                ? `${colors.primary}1F`
                : `${colors.primary}0F`,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <Image
              source={image}
              style={{ width: 50, height: 50 }}
              contentFit="contain"
              transition={150}
            />
          </View>

          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text
              variant="h2"
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: colors.textPrimary,
              }}
            >
              {title}
            </Text>
            <Text
              variant="caption"
              color="textMuted"
              style={{ fontSize: 13, marginTop: 2 }}
            >
              {subtitle}
            </Text>
          </View>

          <Feather
            name="arrow-up-right"
            size={20}
            color={accent ? colors.primary : colors.textMuted}
          />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default RoleSelectScreen;