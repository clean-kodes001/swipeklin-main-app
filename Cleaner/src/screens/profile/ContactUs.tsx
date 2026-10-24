// src/screens/profile/ContactUs.tsx
import React, { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Button, Input, Card } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ContactUs'>;

export default function ContactUsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<{ subject?: string; message?: string }>({});
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const errs: { subject?: string; message?: string } = {};
    if (!subject.trim()) errs.subject = t('errors.required_field', { defaultValue: 'Required' });
    if (!message.trim()) errs.message = t('errors.required_field', { defaultValue: 'Required' });
    setError(errs);
    if (Object.keys(errs).length) return;

    setSending(true);
    await new Promise((r) => setTimeout(r, 600));
    setSending(false);
    navigation.goBack();
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('contactUs.title', { defaultValue: 'Contact us' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          variant="body"
          color="textSecondary"
          style={{ lineHeight: 22, marginBottom: spacing.sm }}
        >
          {t('contactUs.intro', {
            defaultValue: 'Reach out and we will get back to you within 24 hours.',
          })}
        </Text>

        <Card>
          <Input
            label={t('contactUs.subjectLabel', { defaultValue: 'Subject' })}
            value={subject}
            onChangeText={(v) => { setSubject(v); setError((e) => ({ ...e, subject: undefined })); }}
            placeholder={t('contactUs.subjectPlaceholder', { defaultValue: 'Enter message title' })}
            error={error.subject}
          />

          <Input
            label={t('contactUs.messageLabel', { defaultValue: 'Message' })}
            value={message}
            onChangeText={(v) => { setMessage(v); setError((e) => ({ ...e, message: undefined })); }}
            placeholder={t('contactUs.messagePlaceholder', { defaultValue: 'Leave your message' })}
            multiline
            numberOfLines={6}
            error={error.message}
            containerStyle={{ marginTop: spacing.md }}
            style={{ minHeight: 120, textAlignVertical: 'top' }}
          />
        </Card>

        <Button
          label={sending ? t('common.please_wait', { defaultValue: 'Sending…' }) : t('contactUs.submit', { defaultValue: 'Submit form' })}
          onPress={submit}
          loading={sending}
          disabled={sending}
          size="lg"
        />

        <Text variant="caption" color="textMuted" align="center" style={{ marginTop: spacing.sm }}>
          {t('contactUs.footnote', { defaultValue: 'We typically reply within 24 hours.' })}
        </Text>
      </ScrollView>
    </Screen>
  );
}