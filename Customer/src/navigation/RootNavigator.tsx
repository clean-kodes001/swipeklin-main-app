// Customer/src/navigation/RootNavigator.tsx
import React, { useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Linking } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch } from 'react-redux';

import type { RootStackParamList } from './types';

import Splash from '../components/Onboarding/Splash';
import OnboardScreens from '../components/Onboarding/OnboardScreens';
import AuthStack from './AuthStack';
import MainStack from './MainStack';
import ToastHost from '../lib/feedback/Toast';
import StripeRoot from '../components/Shared/StripeRoot';
import PushAndSocketHost from '../components/Shared/PushAndSocketHost';

import type { AppDispatch } from '../state/store';
import { getClean } from '../state/actions/dashboard/getClean';
import UpdateGate from '../components/Shared/UpdateGate';
import { clearPending } from '../state/slices/userSlice';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Deep-link config. NOTE: this must be passed to <NavigationContainer linking={linking} />
 * in App.tsx. Kept here as the single source of truth so all consumers
 * (NavigationContainer, useLinkingURL, manual deep-link handlers) reference
 * the same object.
 */
export const linking = {
  prefixes: ['www.swipeklin.com://', 'https://www.swipeklin.com'],
  config: {
    screens: {
      Main: {
        screens: {
          Tabs: {
            screens: {
              Home: 'home',
              Schedule: 'bookings',
              History: 'history',
              Payments: 'payments',
              Profile: 'profile',
            },
          },
          ActiveClean: 'active-clean/:bookingId',
          ChatRoom: 'chat/:bookingId',
          PaymentDetails: 'payment/:paymentId',
          PaymentMethod: 'payment-methods',
          BookingDetails: 'booking/:bookingId',
          EditBooking: 'booking/:bookingId/edit',
          HistoryDetails: 'history/:bookingId',
        },
      },
      Auth: {
        screens: {
          Welcome: 'welcome',
          Login: 'login',
          SignupEmail: 'signup',
          VerifyOtp: 'verify',
          CreatePassword: 'create-password',
          ProfilePhoto: 'onboarding/photo',
          ProfileDetails: 'onboarding/details',
          Congratulations: 'onboarding/done',
        },
      },
    },
  },
};

interface RootNavigatorProps {
  authed: boolean;
  onAuthComplete: () => void;
}

export default function RootNavigator({
  authed,
  onAuthComplete,
}: RootNavigatorProps) {
  const dispatch = useDispatch<AppDispatch>();
  const appLinkSeenRef = useRef(false);



    const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
            dispatch(clearPending());

    const sub = AppState.addEventListener('change', (next) => {
      const prev = appStateRef.current;
      // Returned to the app from the OS (browser, phone app, etc.)
      if (prev.match(/inactive|background/) && next === 'active') {
        dispatch(clearPending());
      }
      appStateRef.current = next;
    });
    return () => sub.remove();
  }, [dispatch]);
 
  return (
    <StripeRoot>
      <Stack.Navigator
        key={authed ? 'main' : 'guest'}
        initialRouteName={authed ? 'Main' : 'Splash'}
        screenOptions={{ headerShown: false, animation: 'fade' }}
      >
        {authed ? (
          <Stack.Screen name="Main" component={MainStack} />
        ) : (
          <>
            <Stack.Screen name="Splash" component={Splash} />
            <Stack.Screen name="Onboard" component={OnboardScreens} />
            <Stack.Screen name="Auth">
              {() => <AuthStack onComplete={onAuthComplete} />}
            </Stack.Screen>
          </>
        )}
      </Stack.Navigator>

      {/* Tree-level side-effect hosts — siblings of the navigator, not children. */}
{authed && <PushAndSocketHost />}
      <UpdateGate />
      <ToastHost />
    </StripeRoot>
  );
}