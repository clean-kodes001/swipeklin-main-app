// src/components/Auth/steps/CreatePasswordStep.tsx
import React, { useState } from 'react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../Customer/src/theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Text, Button, Input, Screen } from '../../Customer/src/ui';
import { HeaderWithStep } from './_shared';
import type { AuthStackParamList } from '../../Customer/src/navigation/types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'CreatePassword'>;
type Route = RouteProp<AuthStackParamList, 'CreatePassword'>;

const CreatePasswordStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const [password, setPassword] = useState('');
  const canContinue = password.length >= 8;

  return (
    <Screen padded scroll keyboardAvoiding>
      <HeaderWithStep onBack={() => navigation.goBack()} active={2} />
      <Text variant="h1" style={{ marginBottom: spacing.xs }}>{t('auth.create_password.title')}</Text>
      <Text variant="body" color="textSecondary" style={{ marginBottom: spacing.xl }}>
        {t('auth.create_password.subtitle')}
      </Text>

      <Input
        label={t('auth.create_password.label')}
        placeholder={t('auth.create_password.placeholder')}
        leftIcon="lock"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Button
        label={t('auth.create_password.continue')}
        onPress={() =>
          navigation.navigate('ProfilePhoto', {
            signupData: { email: route.params.email, password },
          })
        }
        disabled={!canContinue}
        size="lg"
        style={{ marginTop: spacing.xl }}
      />
    </Screen>
  );
};

export default CreatePasswordStep;