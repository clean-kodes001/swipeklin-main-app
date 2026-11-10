// Cleaner/navigation/RootNavigator.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';

import AuthStack from './AuthStack';
import MainStack from './MainStack';
import type { AuthStackParamList, RootStackParamList } from './types';

import Splash from '../components/Onboarding/Splash';
import OnboardScreens from '../components/Onboarding/OnboardScreens';
import { AppDispatch, RootState } from '../store/store';
import { getOnboardingStatus } from '../store/actions/profile/getOnboardingStatus';

import type { RootState as CustomerRootState } from '../../Customer/src/state/slices/rootReducer';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const ONBOARD_SEEN_KEY = 'cleaner.onboard_seen';

interface Props {
  onAuthComplete?: () => void;
}

export const RootNavigator: React.FC<Props> = ({ onAuthComplete }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { user, onboardingStatus } = useSelector((s: RootState) => s.user);

  const intendedRole = useSelector(
    (s: CustomerRootState) => s.authIntent?.role,
  );

  const isAuthed = !!user;

  // ── Fetch onboarding status once authed without a status ────────
  const [statusTimedOut, setStatusTimedOut] = useState(false);
  useEffect(() => {
    if (!isAuthed || onboardingStatus || statusTimedOut) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) setStatusTimedOut(true);
    }, 6000);
    console.log('[🔍 CleanerRoot] fetching onboardingStatus…');
    dispatch(getOnboardingStatus() as any)
      .then((res: any) => {
        console.log(
          '[🔍 CleanerRoot] onboardingStatus fetched:',
          JSON.stringify(res?.payload ?? res, null, 2),
        );
      })
      .catch((e: any) => {
        console.warn('[🔍 CleanerRoot] onboardingStatus fetch failed:', e);
      })
      .finally(() => {
        if (!cancelled) {
          clearTimeout(timer);
          setStatusTimedOut(true);
        }
      });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isAuthed, onboardingStatus, statusTimedOut, dispatch]);

  // ── Compute the entry point (stable, memo'd) ────────────────────
  const initialRouteName = useMemo(() => {
    if (!user) {
      console.log('[🔍 CleanerRoot] compute: no user → null');
      return null;
    }
    if (!onboardingStatus) {
      console.log('[🔍 CleanerRoot] compute: no onboardingStatus yet → null');
      return null;
    }

    const onboarding = onboardingStatus.onboarding_status;

    const canAccessApp =
      onboardingStatus.can_access_app === 1 ||
      onboardingStatus.can_access_app === true;

    const needsBioUpdate =
      onboarding?.bio_data === 1 || onboarding?.bio_data === true;
    const needsDocumentUpdate =
      onboarding?.document_upload === 1 || onboarding?.document_upload === true;
    const needsAvatarUpdate =
      Array.isArray(onboarding?.required_bio_fields) &&
      onboarding.required_bio_fields.includes('avatar');

    const hasPhoto =
      user.has_real_avatar === true || user.has_real_avatar === 1;
    const profileComplete = user.profile === true || user.profile === 1;
    const trainingDone =
      onboardingStatus.training_status === 1 ||
      onboardingStatus.training_status === true;

    const bioComplete = !!(
      user.first_name &&
      user.last_name &&
      user.dob &&
      user.address &&
      user.country_id &&
      user.state_id &&
      user.city_id
    );

    // ── Full decision state dump ─────────────────────────────────
    console.log('[🔍 CleanerRoot] ───────── DECISION STATE ─────────');
    console.log('[🔍 CleanerRoot] onboardingStatus:', {
      can_access_app: onboardingStatus.can_access_app,
      training_status: onboardingStatus.training_status,
      status: onboardingStatus.status,
      onboarding_status: onboarding,
    });
    console.log('[🔍 CleanerRoot] user fields:', {
      has_real_avatar: user.has_real_avatar,
      profile: user.profile,
      first_name: user.first_name,
      last_name: user.last_name,
      dob: user.dob,
      address: user.address,
      country_id: user.country_id,
      state_id: user.state_id,
      city_id: user.city_id,
    });
    console.log('[🔍 CleanerRoot] computed flags:', {
      canAccessApp,
      needsBioUpdate,
      needsDocumentUpdate,
      needsAvatarUpdate,
      hasPhoto,
      profileComplete,
      trainingDone,
      bioComplete,
    });

    // ── Compute entry point ──────────────────────────────────────
    let result: keyof any;

    if (!canAccessApp) {
      if (needsBioUpdate || needsDocumentUpdate) {
        result = needsAvatarUpdate
          ? 'step2'
          : needsBioUpdate && !needsDocumentUpdate
          ? 'step3'
          : needsDocumentUpdate && !needsBioUpdate
          ? 'step4'
          : 'step3';
      } else if (!profileComplete || !trainingDone) {
        result = !hasPhoto
          ? 'step2'
          : !bioComplete
          ? 'step3'
          : !profileComplete
          ? 'step4'
          : 'step5';
      } else {
        result = 'pendingReview';
      }
    } else if (
      onboarding?.status === 'approved' &&
      (!onboarding?.needs_update ||
        onboarding?.needs_update === false ||
        onboarding?.needs_update === 0) &&
      (!needsBioUpdate || needsBioUpdate === false) &&
      (!needsDocumentUpdate || needsDocumentUpdate === false)
    ) {
      result = 'Tabs';
    } else if (trainingDone) {
      result = 'Tabs';
    } else {
      result = 'step1';
    }

    console.log('[🔍 CleanerRoot] → initialRouteName =', result);
    console.log('[🔍 CleanerRoot] ───────────────────────────────');

    return result;
  }, [user, onboardingStatus]);

  // ── onboarding slides seen? ─────────────────────────────────────
  const [onboardSeen, setOnboardSeen] = useState<boolean | null>(null);
  useEffect(() => {
    if (isAuthed) return;
    AsyncStorage.getItem(ONBOARD_SEEN_KEY)
      .then((v) => {
        console.log('[🔍 CleanerRoot] onboardSeen =', v);
        setOnboardSeen(v === 'true');
      })
      .catch(() => setOnboardSeen(false));
  }, [isAuthed]);

  // ── Gate: guest awaiting onboardSeen ────────────────────────────
  if (!isAuthed && onboardSeen === null) return null;

  // ── Gate: authed but no route decision yet (no spinner) ─────────
  if (isAuthed && initialRouteName === null) {
    // Timeout fallback: no spinner, no blank screen — just mount MainStack
    // at step1 and let the fetch complete in the background.
    if (statusTimedOut) {
      console.log('[🔍 CleanerRoot] status timeout → step1 fallback');
      return <MainStack initialRouteName="step1" />;
    }
    // No spinner — show nothing for the brief fetch window.
    console.log('[🔍 CleanerRoot] waiting for onboardingStatus (no spinner)');
    return null;
  }

  // ── Authed + route decided ──────────────────────────────────────
  if (isAuthed && initialRouteName !== null) {
    console.log('[🔍 CleanerRoot] mounting MainStack @', initialRouteName);
    return (
      <MainStack
        key={`main-${initialRouteName}`}
        initialRouteName={initialRouteName}
      />
    );
  }

  // ── Guest ───────────────────────────────────────────────────────
  const cleanAuthInitialRoute: keyof AuthStackParamList =
    intendedRole === 'cleaner' ? 'SignupEmail' : 'Welcome';

  return (
    <RootStack.Navigator
      key="unauth"
      screenOptions={{ headerShown: false, animation: 'fade' }}
      initialRouteName={onboardSeen ? 'Auth' : 'Splash'}
    >
      {onboardSeen ? (
        <RootStack.Screen name="Auth">
          {() => (
            <AuthStack
              onAuthComplete={onAuthComplete}
              initialRouteName={cleanAuthInitialRoute}
            />
          )}
        </RootStack.Screen>
      ) : (
        <>
          <RootStack.Screen name="Splash" component={Splash} />
          <RootStack.Screen name="Onboard" component={OnboardScreens} />
          <RootStack.Screen name="Auth">
            {() => (
              <AuthStack
                onAuthComplete={onAuthComplete}
                initialRouteName={cleanAuthInitialRoute}
              />
            )}
          </RootStack.Screen>
        </>
      )}
    </RootStack.Navigator>
  );
};

export default RootNavigator;