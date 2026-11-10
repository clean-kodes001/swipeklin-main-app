// /Auth/AuthFlow.tsx
import React, { useCallback } from 'react';
import { useRoute } from '@react-navigation/native';
import { useDispatch } from 'react-redux';

import WelcomeStep from './steps/WelcomeStep';
import RoleSelectScreen from './RoleSelectScreen';
import LoginStep from './steps/LoginStep';
import CreateOptionsStep from './steps/CreateOptionsStep';
import SignupEmailStep from './steps/SignupEmailStep';
import VerifyOtpStep from './steps/VerifyOtpStep';
import CreatePasswordStep from './steps/CreatePasswordStep';
import ProfilePhotoStep from './steps/ProfilePhotoStep';
import ProfileDetailsStep from './steps/ProfileDetailsStep';
import { setUser } from '../Customer/src/state/slices/userSlice';
import { clearIntendedRole } from '../Customer/src/state/slices/authIntentSlice';

interface AuthFlowProps {
  onComplete?: () => void;
}

export const AuthFlow: React.FC<AuthFlowProps> = ({ onComplete }) => {
  const route = useRoute<any>();
  const dispatch = useDispatch();

  const safeComplete = useCallback(() => {
    if (typeof onComplete === 'function') onComplete();
    else console.warn('[🔍 AuthFlow] onComplete missing — skipping');
  }, [onComplete]);

  const handleAuthed = useCallback(
    (user: any) => {
      if (!user) {
        console.warn('[🔍 AuthFlow] handleAuthed: no user');
        return;
      }
      console.log('[🔍 AuthFlow] setUser', user.id, 'role:', user.role);
      dispatch(setUser(user));
      dispatch(clearIntendedRole());
      safeComplete();
    },
    [dispatch, safeComplete],
  );

  console.log('[🔍 AuthFlow] route =', route.name);

  switch (route.name) {
    case 'Welcome':
      return <WelcomeStep />;
    case 'RoleSelect':
      return <RoleSelectScreen />;
    case 'Login':
      return <LoginStep onComplete={handleAuthed} />;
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
      return <ProfileDetailsStep onComplete={safeComplete} />;
    default:
      console.warn('[🔍 AuthFlow] UNKNOWN ROUTE:', route.name);
      return null;
  }
};

export default AuthFlow;