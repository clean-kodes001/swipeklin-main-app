// Cleaner/screens/Onboarding/Intro.tsx
import React from 'react';
import { Image, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button } from '../../ui';
import { useTheme } from '@theme';

const Intro: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { spacing } = theme;
  const navigation = useNavigation<any>();

  return (
    <Screen padded>
      <View style={{ flex: 1, justifyContent: 'space-around', alignItems: 'center' }}>
        <Image
          source={require('../../../assets/media/logo/swipekin-logo.png')}
          style={{ width: 200, height: 200, resizeMode: 'contain' }}
        />
        <Text variant="h2" align="center" style={{ marginBottom: spacing.md }}>
          {t('intro.next_job_starts_here')}
        </Text>
        <Button
          label={t('onboarding.get_started')}
          onPress={() => navigation.replace('Welcome')}
          size="lg"
          fullWidth
        />
      </View>
    </Screen>
  );
};

export default Intro;