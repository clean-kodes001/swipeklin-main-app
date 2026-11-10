// Customer/src/navigation/AuthStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AuthFlow from '../../../Auth/AuthFlow';
import type { AuthStackParamList } from './types';

export type { AuthStackParamList };

const Stack = createNativeStackNavigator<AuthStackParamList>();

interface AuthStackProps {
  onComplete: () => void;
}

// CongratulationsStep removed — ProfileDetails completes the flow.
const SCREENS: (keyof AuthStackParamList)[] = [
  'Welcome',
  'RoleSelect',   // ← new: account-type picker
  'Login',
  'CreateOptions',
  'SignupEmail',
  'VerifyOtp',
  'CreatePassword',
  'ProfilePhoto',
  'ProfileDetails',
];

export default function AuthStack({ onComplete }: AuthStackProps) {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      {SCREENS.map(name => (
        <Stack.Screen key={name} name={name as any}>
          {props => (
            <AuthFlow {...(props as any)} onComplete={onComplete} />
          )}
        </Stack.Screen>
      ))}
    </Stack.Navigator>
  );
}