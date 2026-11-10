// Cleaner/screens/Onboarding/ForgotPasswordOtp.tsx
import React from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';

import ForgotPasswordSheet from '../../components/Auth/steps/ForgotPasswordSheet';

const ForgotPasswordOtp: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  return (
    <ForgotPasswordSheet
      visible
      onClose={() => navigation.goBack()}
      initialEmail={route.params?.email ?? ''}
    />
  );
};

export default ForgotPasswordOtp;