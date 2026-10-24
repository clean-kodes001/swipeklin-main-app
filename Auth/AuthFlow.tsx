// src/components/Auth/AuthFlow.tsx
import React from 'react';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { AuthStackParamList } from '../Customer/src/navigation/types';

import WelcomeStep from './steps/WelcomeStep';
import LoginStep from './steps/LoginStep';
import CreateOptionsStep from './steps/CreateOptionsStep';
import SignupEmailStep from './steps/SignupEmailStep';
import VerifyOtpStep from './steps/VerifyOtpStep';
import CreatePasswordStep from './steps/CreatePasswordStep';
import ProfilePhotoStep from './steps/ProfilePhotoStep';
import ProfileDetailsStep from './steps/ProfileDetailsStep';
import CongratulationsStep from './steps/CongratulationsStep';

type Nav = NativeStackNavigationProp<AuthStackParamList>;

interface AuthFlowProps {
  onComplete: () => void;
}

export const AuthFlow: React.FC<AuthFlowProps> = ({ onComplete }) => {
  const route = useRoute<any>();
  const navigation = useNavigation<Nav>();

  switch (route.name) {
    case 'Welcome':
      return <WelcomeStep />;
    case 'Login':
      return <LoginStep onComplete={onComplete} />;
    case 'CreateOptions':
      return <CreateOptionsStep />;
    case 'SignupEmail':
      return <SignupEmailStep />;
    case 'VerifyOtp':
      return <VerifyOtpStep />;
    case 'CreatePassword':
      return <CreatePasswordStep />;
    case 'ProfilePhoto':
      return <ProfilePhotoStep />;
    case 'ProfileDetails':
      return <ProfileDetailsStep onComplete={onComplete} />;
    case 'Congratulations':
      return <CongratulationsStep onComplete={onComplete} />;
    default:
      return null;
  }
};

export default AuthFlow;