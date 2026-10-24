// src/navigation/AuthStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from './types';
import AuthFlow from '../../../Auth/AuthFlow';

const Stack = createNativeStackNavigator<AuthStackParamList>();

interface AuthStackProps {
  onComplete: () => void;
}

export default function AuthStack({ onComplete }: AuthStackProps) {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      {(Object.keys({
        Welcome: undefined,
        Login: undefined,
        CreateOptions: undefined,
        SignupEmail: undefined,
        VerifyOtp: undefined,
        CreatePassword: undefined,
        ProfilePhoto: undefined,
        ProfileDetails: undefined,
        Congratulations: undefined,
      }) as (keyof AuthStackParamList)[]).map((name) => (
        <Stack.Screen key={name} name={name as any}>
          {(props) => <AuthFlow {...(props as any)} onComplete={onComplete} />}
        </Stack.Screen>
      ))}
    </Stack.Navigator>
  );
}