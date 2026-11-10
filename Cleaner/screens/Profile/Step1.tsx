// Cleaner/screens/Profile/Step1.tsx
import React from 'react';
import { Image, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button } from '../../ui';
import { useTheme } from '@theme';
import StepsTopbar from '../../components/Onboarding/StepsBar';
import { goToImageStep } from '../../store/actions/profile/goToImageStep';

const Step1: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const dispatch = useDispatch<any>();
  const { user } = useSelector((s: any) => s.user);

  const handleNext = () => {
    dispatch(
      goToImageStep({
        nextStage: 2,
        navigation,
        data: null,
        nextPage: 'step2',
      }),
    );
  };

  return (
    <Screen>
      <StepsTopbar />
      <View style={{ flex: 1, paddingHorizontal: 18, justifyContent: 'space-evenly', alignItems: 'center' }}>
        <View style={{ alignItems: 'center' }}>
          <Image source={require('../../../assets/media/icons/tick.png')} />
          <Text variant="h3" align="center" style={{ marginTop: spacing.md, maxWidth: '95%' }}>
            <Text variant="h3" color="primary">{user?.email}</Text>{' '}
            {t('onboarding.verified_email_suffix', { defaultValue: 'is a verified email' })}
          </Text>
        </View>
        <Button
          label={t('common.next')}
          onPress={handleNext}
          size="lg"
          fullWidth
          style={{ marginVertical: 16 }}
        />
      </View>
    </Screen>
  );
};

export default Step1;