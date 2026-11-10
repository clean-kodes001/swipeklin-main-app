// Cleaner/components/Onboarding/PendingReview.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Image, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button } from '../../ui';
import { useTheme } from '@theme';
import { getOnboardingStatus } from '../../store/actions/profile/getOnboardingStatus';
import { logOut } from '../../store/reducer/userSlice';
import { resolveOnboardingRoute } from '../../utils/resolveOnboardingRoute';
import { showToast } from '../../utils/showToast';

const PendingReview: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const dispatch = useDispatch<any>();
  const { onboardingStatus } = useSelector((s: any) => s.user);
  const [refreshing, setRefreshing] = useState(false);

  const checkStatus = useCallback(
    async ({ silent }: { silent?: boolean } = {}) => {
      setRefreshing(true);
      try {
        const status = await dispatch(getOnboardingStatus()).unwrap();
        const nextRoute = resolveOnboardingRoute(status);
        if (!nextRoute) throw new Error('Empty onboarding status payload');
        setRefreshing(false);
        if (nextRoute === 'dashboard') {
          setTimeout(() => {
            navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
          }, 100);
          return;
        }
        if (nextRoute === 'pendingReview') {
          if (!silent) {
            showToast({ type: 1, message: t('onboarding.still_under_review') });
          }
          return;
        }
        navigation.navigate(nextRoute);
      } catch {
        setRefreshing(false);
        if (!silent) {
          showToast({ type: 0, message: t('onboarding.status_check_failed') });
        }
      }
    },
    [dispatch, navigation, t],
  );

  useFocusEffect(
    useCallback(() => {
      checkStatus({ silent: true });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') checkStatus({ silent: true });
    });
    return () => sub.remove();
  }, [checkStatus]);

  const status = onboardingStatus?.onboarding_status?.status;
  const bodyKey =
    status === 'pending_approval'
      ? 'onboarding.pending_approval_body'
      : 'onboarding.pending_review_body';

  return (
    <Screen padded>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Image
          style={{ width: 120, height: 120, marginBottom: 24 }}
          source={require('../../../assets/media/icons/icons8-easy-100.png')}
        />
        <Text variant="h2" align="center" style={{ marginBottom: 8, maxWidth: '90%' }}>
          {t('onboarding.pending_review_title')}
        </Text>
        <Text
          variant="body"
          color="textSecondary"
          align="center"
          style={{ marginBottom: 24, maxWidth: '90%', lineHeight: 24 }}
        >
          {t(bodyKey)}
        </Text>
        <Button
          label={t('onboarding.check_status')}
          onPress={() => checkStatus()}
          loading={refreshing}
          disabled={refreshing}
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

export default PendingReview;