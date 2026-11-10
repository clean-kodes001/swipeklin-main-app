// Cleaner/screens/Onboarding/Login.tsx
import React from 'react';
import { useNavigation } from '@react-navigation/native';

import LoginStep from '../../components/Auth/steps/LoginStep';

const Login: React.FC = () => {
  const navigation = useNavigation<any>();
  // LoginStep is self-contained — Redux `setUser` flips the tree.
  return <LoginStep />;
};

export default Login;