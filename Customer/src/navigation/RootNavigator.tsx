// src/navigation/RootNavigator.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';

import Splash from '../components/Onboarding/Splash';
import OnboardScreens from '../components/Onboarding/OnboardScreens';
import AuthStack from './AuthStack';
import MainStack from './MainStack';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface RootNavigatorProps {
  authed: boolean;
  onAuthComplete: () => void;
}

export default function RootNavigator({ authed, onAuthComplete }: RootNavigatorProps) {
  return (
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
  );
}