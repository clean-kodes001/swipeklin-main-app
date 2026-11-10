// Cleaner/components/Onboarding/SuccessMessage.tsx
import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button } from '../../ui';
import { useTheme } from '@theme';
import { getOnboardingStatus } from '../../store/actions/profile/getOnboardingStatus';
import { getProfile } from '../../store/actions/profile/getProfile';
import { logOut } from '../../store/reducer/userSlice';
import { resolveOnboardingRoute } from '../../utils/resolveOnboardingRoute';
import { showToast } from '../../utils/showToast';

const SuccessMessage: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const dispatch = useDispatch<any>();
  const { onboardingStatus: currentOnboardingStatus } = useSelector((s: any) => s.user);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    dispatch(getOnboardingStatus());
  }, [dispatch]);

  useEffect(() => {
    if (!currentOnboardingStatus) return;
    const canAccessApp =
      currentOnboardingStatus.can_access_app === 1 ||
      currentOnboardingStatus.can_access_app === true;
    const isApproved =
      currentOnboardingStatus.onboarding_status?.status === 'approved';
    const noUpdates =
      !currentOnboardingStatus.onboarding_status?.needs_update ||
      currentOnboardingStatus.onboarding_status?.needs_update === false ||
      currentOnboardingStatus.onboarding_status?.needs_update === 0;
    const noBio =
      !currentOnboardingStatus.onboarding_status?.bio_data ||
      currentOnboardingStatus.onboarding_status?.bio_data === false ||
      currentOnboardingStatus.onboarding_status?.bio_data === 0;
    const noDoc =
      !currentOnboardingStatus.onboarding_status?.document_upload ||
      currentOnboardingStatus.onboarding_status?.document_upload === false ||
      currentOnboardingStatus.onboarding_status?.document_upload === 0;

    if (canAccessApp && isApproved && noUpdates && noBio && noDoc) {
      setTimeout(() => {
        navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
      }, 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentOnboardingStatus]);

  const handleOkPress = async () => {
    setLoading(true);
    const timeout = setTimeout(() => setLoading(false), 15000);
    try {
      const status = await dispatch(getOnboardingStatus()).unwrap();
      clearTimeout(timeout);
      const nextRoute = resolveOnboardingRoute(status);
      if (!nextRoute) throw new Error('Empty onboarding status payload');
      setLoading(false);
      if (nextRoute === 'dashboard') {
        setTimeout(() => {
          navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
        }, 100);
        return;
      }
      navigation.navigate(nextRoute);
    } catch (error) {
      clearTimeout(timeout);
      showToast({ type: 0, message: t('onboarding.status_check_failed') });
      try {
        await dispatch(getProfile()).unwrap();
      } catch {}
      setLoading(false);
    }
  };

  const needsUpdates =
    currentOnboardingStatus?.onboarding_status?.bio_data === 1 ||
    currentOnboardingStatus?.onboarding_status?.bio_data === true ||
    currentOnboardingStatus?.onboarding_status?.document_upload === 1 ||
    currentOnboardingStatus?.onboarding_status?.document_upload === true;

  return (
    <Screen padded>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Image
          style={{ width: 120, height: 120, marginBottom: 24 }}
          source={require('../../../assets/media/icons/icons8-easy-100.png')}
        />
        {needsUpdates ? (
          <View
            style={{
              width: '90%',
              marginBottom: 16,
              padding: 16,
              borderRadius: theme.radius.md,
              borderWidth: 1,
              borderColor: theme.colors.warning,
              backgroundColor: theme.colors.warningSoft,
            }}
          >
            <Text variant="body" weight="bold" align="center" color="warning" style={{ marginBottom: 8 }}>
              {currentOnboardingStatus.onboarding_status?.message ??
                t('onboarding.application_needs_updates')}
            </Text>
            {currentOnboardingStatus.onboarding_status?.comment ? (
              <Text variant="bodySmall" align="center" color="warning" style={{ marginBottom: 8, lineHeight: 22 }}>
                {currentOnboardingStatus.onboarding_status.comment}
              </Text>
            ) : null}
            {(currentOnboardingStatus.onboarding_status?.rejected_by ||
              currentOnboardingStatus.onboarding_status?.rejected_at) && (
              <Text variant="caption" align="center" color="warning" style={{ fontStyle: 'italic' }}>
                {currentOnboardingStatus.onboarding_status.rejected_by &&
                  t('onboarding.rejected_by', {
                    name: currentOnboardingStatus.onboarding_status.rejected_by,
                  })}
                {currentOnboardingStatus.onboarding_status.rejected_at &&
                  ` ${t('onboarding.rejected_on', {
                    date: new Date(
                      currentOnboardingStatus.onboarding_status.rejected_at,
                    ).toLocaleDateString(),
                  })}`}
              </Text>
            )}
          </View>
        ) : (
          <Text
            variant="h2"
            align="center"
            style={{ maxWidth: '90%', lineHeight: 30, marginBottom: 8 }}
          >
            {t('onboarding.account_under_review')}
          </Text>
        )}
        <Button
          label={t('common.ok')}
          onPress={handleOkPress}
          loading={loading}
          disabled={loading}
          size="lg"
          fullWidth
        />
        <Button
          label={t('common.logout')}
          variant="outline"
          onPress={() => dispatch(logOut())}
          size="lg"
          fullWidth
          style={{ marginTop: 12 }}
        />
      </View>
    </Screen>
  );
};

export default SuccessMessage;