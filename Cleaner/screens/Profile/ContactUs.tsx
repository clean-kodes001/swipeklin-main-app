// Cleaner/screens/Profile/ContactUs.tsx
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { Feather } from '@expo/vector-icons';

import { Screen, Button, Head, Text } from '../../ui';
import { useTheme } from '@theme';
import TextInputField from '../../components/Inputs/TextInputField';
import TextAreaInputField from '../../components/Inputs/TextAreaInputField';
import { formHandler } from '../../utils/formhandler';
import { showToast } from '../../utils/showToast';
import { contactUs } from '../../store/actions/profile/contactUs';

const contactUsSchema = Yup.object().shape({
  message_title: Yup.string().trim().required('Message title is required'),
  message: Yup.string().trim().required('Message is required'),
});

const ContactUs: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();

  const uiPending = useSelector((s: any) => s.ui?.pending);
  const userPending = useSelector((s: any) => s.user?.pending);
  const pending = !!(uiPending || userPending);

  const [sent, setSent] = useState(false);
  const [sentMessage, setSentMessage] = useState('');

  const form = useFormik<any>({
    initialValues: { message_title: '', message: '' },
    validationSchema: contactUsSchema,
    onSubmit: async (values, helpers) => {
      Keyboard.dismiss();
      try {
        const res = await dispatch(
          contactUs({
            payload: {
              message_title: values.message_title.trim(),
              message: values.message.trim(),
            },
          }),
        ).unwrap();

        console.log('[CONTACT-US] success payload =', res);

        const msg =
          res?.message ??
          t('contactUs.success', {
            defaultValue: 'Message sent. We will get back to you soon.',
          });

        // 1. Visible success screen (always works)
        setSentMessage(msg);
        setSent(true);

        // 2. Toast (best-effort — may be a no-op depending on setup)
        try {
          showToast({ type: 1, message: msg });
          console.log('[CONTACT-US] toast dispatched');
        } catch (toastErr) {
          console.warn('[CONTACT-US] toast threw', toastErr);
        }

        helpers.resetForm();
      } catch (err: any) {
        console.warn('[CONTACT-US] error payload =', err);
        const message =
          typeof err === 'string'
            ? err
            : err?.message ??
              t('contactUs.error', {
                defaultValue:
                  'Could not send your message. Please try again.',
              });

        // Visible error — Alert (always works)
        Alert.alert(
          t('common.error', { defaultValue: 'Error' }),
          message,
          [{ text: t('common.ok', { defaultValue: 'OK' }) }],
        );

        // Plus toast (best-effort)
        try {
          showToast({ type: 0, message });
        } catch (toastErr) {
          console.warn('[CONTACT-US] error toast threw', toastErr);
        }
      }
    },
  });

  const dismissKeyboard = useCallback(() => Keyboard.dismiss(), []);
  const canSubmit =
    form.dirty && form.isValid && !pending && !form.isSubmitting;

  return (
    <Screen edges={['top', 'bottom']}>
      <View
        style={{
          paddingHorizontal: spacing.xl,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <Head
          pageTitle={t('contactUs.title')}
          type={2}
          navigation={navigation}
        />
      </View>

      {sent ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 32,
          }}
        >
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: colors.primarySoft ?? '#E5F5EE',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}
          >
            <Feather name="check" size={34} color={colors.primary} />
          </View>
          <Text
            variant="h3"
            weight="semibold"
            align="center"
            style={{ marginBottom: 8 }}
          >
            {t('contactUs.thanks_title', {
              defaultValue: 'Message sent',
            })}
          </Text>
          <Text
            variant="body"
            color="textMuted"
            align="center"
            style={{ maxWidth: 300, lineHeight: 22 }}
          >
            {sentMessage ||
              t('contactUs.thanks_body', {
                defaultValue:
                  'We received your message and will respond within 1 business day.',
              })}
          </Text>
          <Button
            label={t('common.back', { defaultValue: 'Back' })}
            onPress={() => navigation.goBack()}
            size="lg"
            style={{ marginTop: 24, minWidth: 180 }}
          />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable onPress={dismissKeyboard} style={{ flex: 1 }}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={{
                flexGrow: 1,
                paddingHorizontal: spacing.xl,
                paddingTop: 12,
                paddingBottom: 24,
              }}
              showsVerticalScrollIndicator={false}
            >
              <TextInputField
                {...formHandler('message_title', form)}
                placeholder={t('contactUs.message_title_placeholder')}
                label={t('contactUs.message_title_label')}
                returnKeyType="next"
              />
              {form.touched.message_title && form.errors.message_title ? (
                <Text variant="caption" color="danger" style={{ marginTop: 4 }}>
                  {String(form.errors.message_title)}
                </Text>
              ) : null}

              <View style={{ flex: 1, marginTop: 22 }}>
                <TextAreaInputField
                  {...formHandler('message', form)}
                  placeholder={t('contactUs.message_placeholder')}
                  label={t('contactUs.message_label')}
                  mainStyles={{ flex: 1, minHeight: 160 }}
                />
                {form.touched.message && form.errors.message ? (
                  <Text variant="caption" color="danger" style={{ marginTop: 4 }}>
                    {String(form.errors.message)}
                  </Text>
                ) : null}
              </View>

              <Button
                label={t('contactUs.submit')}
                disabled={!canSubmit}
                loading={pending || form.isSubmitting}
                onPress={() => {
                  dismissKeyboard();
                  form.handleSubmit();
                }}
                size="lg"
                fullWidth
                style={{ marginTop: 16 }}
              />

              <Text
                variant="caption"
                color="textMuted"
                align="center"
                style={{ marginTop: 12 }}
              >
                {t('contactUs.hint', {
                  defaultValue: 'We usually respond within 1 business day.',
                })}
              </Text>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
};

export default ContactUs;