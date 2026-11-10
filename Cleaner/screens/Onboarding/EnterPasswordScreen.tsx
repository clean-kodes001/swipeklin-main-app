// Cleaner/screens/Onboarding/EnterPasswordScreen.tsx
import React from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useFormik } from 'formik';
import { useDispatch } from 'react-redux';
import * as Device from 'expo-device';

import { Screen, Text, Button, Head } from '../../ui';
import { useTheme } from '@theme';
import TextInputField from '../../components/Inputs/TextInputField';
import { formHandler } from '../../utils/formhandler';
import { _enterPasswordSchema } from '../../utils/validationSchemas';
import { login } from '../../store/actions/onboarding/login';

const EnterPasswordScreen: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch<any>();
  const { data } = route.params ?? { data: { email: '' } };

  const form = useFormik<any>({
    initialValues: { password: '' },
    validationSchema: _enterPasswordSchema,
    onSubmit: (values) => {
      dispatch(
        login({
          navigation,
          data: {
            ...values,
            username: data.email,
            device_name: Device.deviceName ?? 'device',
          },
        }),
      );
    },
  });

  return (
    <Screen padded scroll keyboardAvoiding>
      <Head navigation={navigation} />
      <Text variant="h2" style={{ marginBottom: spacing.md }}>
        {t('onboarding.enter_password_heading')}
      </Text>
      <TextInputField
        {...formHandler('password', form)}
        placeholder={t('login.password_placeholder')}
        label={t('login.password_label')}
        type="password"
      />
      <Button
        label={t('common.continue')}
        onPress={() => form.handleSubmit()}
        size="lg"
        fullWidth
        style={{ marginTop: spacing.md }}
      />
    </Screen>
  );
};

export default EnterPasswordScreen;