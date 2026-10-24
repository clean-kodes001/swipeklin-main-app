// src/components/Auth/steps/WelcomeStep.tsx
import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../Customer/src/theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Screen } from '../../Customer/src/ui';
import type { AuthStackParamList } from '../../Customer/src/navigation/types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Welcome'>;

const WelcomeStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  return (
    <Screen padded>
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Image
            source={require('../../assets/images/bg2.png')}
            style={{ width: '100%', height: 431, borderRadius: 15 }}
            contentFit="fill"
          />
        </View>
        <View style={{ alignItems: 'center', paddingHorizontal: spacing.lg, marginBottom: spacing.xxl }}>
          <Text
            variant="h1"
            align="center"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={{ marginBottom: spacing.sm }}
          >
            Ready for a cleaner home?
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            Choose your clean, see your price, and get matched with an available cleaner,  all in just a few taps.
          </Text>
        </View>
        <View style={{ gap: spacing.md, marginBottom: spacing.xl }}>
          <Button
            label={t('auth.welcome.create_account')}
            onPress={() => navigation.navigate('CreateOptions')}
            size="lg"
          />
          <Button
            label={t('auth.welcome.login')}
            variant="outline"
            onPress={() => navigation.navigate('Login')}
            size="lg"
          />
        </View>
      </View>
    </Screen>
  );
};

export default WelcomeStep;