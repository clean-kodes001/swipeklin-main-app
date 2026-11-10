// Cleaner/components/Auth/steps/WelcomeStep.tsx
import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button, ThemeToggle } from '../../../ui';
import { useTheme } from '@theme';
import type { AuthStackParamList } from '../../../navigation/types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Welcome'>;

const WelcomeStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { spacing, radius } = theme;
  const { height } = useWindowDimensions();

  // Scale the hero image to the available height — no more fixed 420px.
  // On a small phone this shrinks, on a tablet it grows a bit but stays
  // capped so buttons never get pushed off-screen.
  const imageHeight = Math.min(Math.max(height * 0.42, 220), 380);

  return (
    <Screen padded>
      <View style={{ flex: 1 }}>
        {/* ── Hero ── */}
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Image
  source={require('../../../../assets/images/bg2.png')}
  style={{
    width: '100%',
height:400,
    borderRadius: radius.xl,
    transform:[{scale:0.98}]
  }}
  contentFit="fill"
/>
        </View>

        {/* ── Copy ── */}
        <View
          style={{
            alignItems: 'center',
            paddingHorizontal: spacing.md,
            marginTop: spacing.lg,
            marginBottom: spacing.lg,
          }}
        >
          <Text
            variant="h2"
            align="center"
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={{ marginBottom: spacing.xs }}
          >
            {t('auth.welcome.headline', {
              defaultValue: 'Ready for a cleaner home?',
            })}
          </Text>
          <Text
            variant="bodySmall"
            color="textSecondary"
            align="center"
            numberOfLines={3}
            style={{ lineHeight: 20 }}
          >
            {t('auth.welcome.tagline', {
              defaultValue:
                'Choose your clean, see your price, and get matched with an available cleaner, all in just a few taps.',
            })}
          </Text>
        </View>

        {/* ── Actions ── */}
        <View style={{ gap: spacing.sm, marginBottom: spacing.sm }}>
          <Button
            label={t('auth.welcome.create_account', {
              defaultValue: 'Create account',
            })}
            onPress={() => navigation.navigate('SignupEmail')}
            size="md"
            fullWidth
          />
          <Button
            label={t('auth.welcome.login', { defaultValue: 'Log in' })}
            variant="outline"
            onPress={() => navigation.navigate('Login')}
            size="md"
            fullWidth
          />
        </View>

        {/* ── Theme toggle ── */}
        <View style={{ alignItems: 'center', marginBottom: spacing.xs }}>
          <ThemeToggle />
        </View>
      </View>
    </Screen>
  );
};

export default WelcomeStep;