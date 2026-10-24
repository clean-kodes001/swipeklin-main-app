// src/components/Auth/steps/CongratulationsStep.tsx
import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../../Customer/src/theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Screen } from '../../Customer/src/ui';

interface Props {
  onComplete: () => void;
}

const CongratulationsStep: React.FC<Props> = ({ onComplete }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  return (
    <Screen padded>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Image
          source={require('../../assets/images/congratulations-confetti.png')}
          style={{ width: '80%', height: 280 }}
          contentFit="contain"
        />
        <Text variant="h1" align="center" style={{ marginTop: spacing.xl }}>
          {t('auth.congratulations.title')}
        </Text>
        <Text variant="h3" color="textSecondary" align="center" style={{ marginTop: spacing.sm }}>
          {t('auth.congratulations.subtitle')}
        </Text>
      </View>
      <Button label={t('auth.congratulations.go_home')} onPress={onComplete} size="lg" />
    </Screen>
  );
};

export default CongratulationsStep;