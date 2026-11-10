// Cleaner/screens/Profile/Step5.tsx
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button, VideoPlayer } from '../../ui';
import { useTheme } from '@theme';
import StepsTopbar from '../../components/Onboarding/StepsBar';
import { getProfile } from '../../store/actions/profile/getProfile';
import { uploadTraining } from '../../store/actions/profile/uploadTraining';
import { authenticated } from '../../store/actions/onboarding/authenticated';
import { getOnboardingStatus } from '../../store/actions/profile/getOnboardingStatus';
import { logOut } from '../../store/reducer/userSlice';

const Step5: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const dispatch = useDispatch<any>();
  const { user } = useSelector((s: any) => s.user);
  const { authenticated: authenticatedState } = useSelector((s: any) => s.data);
  const [trainingError, setTrainingError] = useState(false);

  useEffect(() => {
    dispatch(getProfile());
    dispatch(authenticated());
  }, [dispatch]);

  const submitTraining = async () => {
    setTrainingError(false);
    const formData = new FormData();
    formData.append('training_status', 1);
    try {
      await dispatch(
        uploadTraining({
          nextStage: null,
          navigation,
          data: formData,
          nextPage: null,
          callback: () => dispatch(getOnboardingStatus()),
        }),
      ).unwrap();
    } catch {
      setTrainingError(true);
    }
  };

  const trainingDone =
    user?.document?.training_status === 1 || user?.document?.training_status === true;

  return (
    <Screen>
      <StepsTopbar />
      <Screen padded scroll keyboardAvoiding background="background">
        {authenticatedState?.training_videos?.map((video: any, index: number) => (
          <View key={index} style={{ marginBottom: spacing.lg }}>
            <Text variant="h3" align="center" color="primary" style={{ paddingBottom: 10 }}>
              {video.title}
            </Text>
            <VideoPlayer   uri={video.video} onFinish={submitTraining} />
          </View>
        ))}

        <Text
          variant="h3"
          align="center"
          color={trainingDone ? 'success' : 'warning'}
          style={{ marginVertical: 10 }}
        >
          {trainingDone
            ? t('onboarding.training_watched')
            : t('onboarding.training_not_watched')}
        </Text>
        <Text variant="body" align="center" style={{ marginVertical: 10 }}>
          {t('onboarding.training_required')}
        </Text>

        {trainingDone ? (
          <Button
            label={t('common.next')}
            onPress={() => navigation.navigate('successInfo')}
            size="lg"
            fullWidth
            style={{ marginVertical: 16 }}
          />
        ) : null}
        {trainingError ? (
          <Button
            label={t('common.retry', { defaultValue: 'Retry' })}
            variant="outline"
            onPress={submitTraining}
            size="lg"
            fullWidth
            style={{ marginBottom: 16 }}
          />
        ) : null}
        <Button
          label={t('common.logout_and_come_back')}
          variant="outline"
          onPress={() => dispatch(logOut())}
          size="lg"
          fullWidth
          style={{ marginBottom: 16 }}
        />
      </Screen>
    </Screen>
  );
};

export default Step5;