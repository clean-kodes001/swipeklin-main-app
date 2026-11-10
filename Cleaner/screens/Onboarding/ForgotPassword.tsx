// Cleaner/screens/Onboarding/ForgotPassword.tsx
import React from 'react';
import { useNavigation } from '@react-navigation/native';

import ForgotPasswordSheet from '../../components/Auth/steps/ForgotPasswordSheet';

const ForgotPassword: React.FC = () => {
  const navigation = useNavigation<any>();
  return (
    <ForgotPasswordSheet
      visible
      onClose={() => navigation.goBack()}
      initialEmail=""
    />
  );
};

export default ForgotPassword;