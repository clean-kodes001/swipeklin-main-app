// src/components/Auth/steps/WelcomeStep.tsx
import React, { useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Screen } from '../../Customer/src/ui';
import type { AuthStackParamList } from '../../Customer/src/navigation/types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Welcome'>;

const WelcomeStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // ~42% of screen height, clamped 200..380 px so the CTAs stay above the
  // fold on small phones and the image stays balanced on tablets.
  const imageHeight = useMemo(() => {
    const target = height * 1;
    return Math.max(200, Math.min(target, 380));
  }, [height]);

  const copyMaxWidth = useMemo(
    () => Math.min(width - spacing.xl * 2, 480),
    [width, spacing.xl],
  );

  return (
    <Screen padded>
      <View style={{ flex: 1 }}>
        {/* ── Hero image ── */}
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingTop: spacing.md,
            paddingBottom: spacing.md,
          }}
        >
          <Image
            source={require('../../assets/images/bg2.png')}
            style={{
              width: '100%',
              height: imageHeight + 70,
              borderRadius: spacing.lg,
            }}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
          />
        </View>

        {/* ── Copy ── */}
        <View
          style={{
            alignItems: 'center',
            paddingHorizontal: spacing.lg,
            marginBottom: spacing.lg,
          }}
        >
          <Text
            variant="h2"
            align="center"
            style={{ marginBottom: spacing.sm, maxWidth: copyMaxWidth }}
          >
            {t('auth.welcome.headline', {
              defaultValue: 'Ready for a cleaner home?',
            })}
          </Text>
          <Text
            variant="body"
            color="textSecondary"
            align="center"
            style={{ lineHeight: 22, maxWidth: copyMaxWidth }}
          >
            {t('auth.welcome.tagline', {
              defaultValue:
                'Choose your clean, see your price, and get matched with an available cleaner, all in just a few taps.',
            })}
          </Text>
        </View>

        {/* ── Actions ── */}
        <View
          style={{
            gap: spacing.sm,
            marginBottom: Math.max(insets.bottom, spacing.lg),
          }}
        >
          <Button
            label={t('auth.welcome.create_account', {
              defaultValue: 'Create account',
            })}
            onPress={() => navigation.navigate('RoleSelect', { mode: 'signup' })}
            size="md"
            fullWidth
          />
          <Button
            label={t('auth.welcome.login', { defaultValue: 'Log in' })}
            variant="outline"
            onPress={() => navigation.navigate('RoleSelect', { mode: 'login' })}
            size="md"
            fullWidth
          />
        </View>
      </View>
    </Screen>
  );
};

export default WelcomeStep;