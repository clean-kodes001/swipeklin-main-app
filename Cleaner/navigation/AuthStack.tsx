// Cleaner/navigation/AuthStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from './types';

import WelcomeStep from '../components/Auth/steps/WelcomeStep';
import LoginStep from '../components/Auth/steps/LoginStep';
import SignupEmailStep from '../components/Auth/steps/SignupEmailStep';
import VerifyOtpStep from '../components/Auth/steps/VerifyOtpStep';
import CreatePasswordStep from '../components/Auth/steps/CreatePasswordStep';

const Stack = createNativeStackNavigator<AuthStackParamList>();

interface Props {
  onAuthComplete?: () => void;
  initialRouteName?: keyof AuthStackParamList;
}

export const AuthStack: React.FC<Props> = ({
  onAuthComplete,
  initialRouteName = 'Login',
}) => {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="Welcome" component={WelcomeStep} />
      <Stack.Screen name="Login" component={LoginStep} />
      <Stack.Screen name="SignupEmail" component={SignupEmailStep} />
      <Stack.Screen name="VerifyOtp" component={VerifyOtpStep} />
      <Stack.Screen name="CreatePassword" component={CreatePasswordStep} />
    </Stack.Navigator>
  );
};

export default AuthStack;