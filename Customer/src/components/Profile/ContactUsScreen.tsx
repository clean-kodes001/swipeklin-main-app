// src/components/Profile/ContactUsScreen.tsx
import React, { useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  Linking,
  TouchableOpacity,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Button, Input, Screen, AppBar, Card, Divider } from '../../ui';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ContactUs'>;

const SUPPORT_EMAIL = 'support@swipeklin.com';
const SUPPORT_PHONE = '+14165550100';
const SUPPORT_WHATSAPP = '14165550100';

const MESSAGE_MAX = 500;

export default function ContactUsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // ── Subject quick-picks ───────────────────────────────────
  const QUICK_SUBJECTS = [
    'Booking issue',
    'Payment question',
    'Cleaner feedback',
    'Account help',
  ];

  // ── Validation ────────────────────────────────────────────
  const validate = () => {
    const next: Record<string, string> = {};
    if (!subject.trim()) next.subject = t('errors.required_field');
    if (!message.trim()) next.message = t('errors.required_field');
    if (message.length > MESSAGE_MAX)
      next.message = `Message is too long (${message.length}/${MESSAGE_MAX}).`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // ── Submit ────────────────────────────────────────────────
  const submit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      // TODO: POST /support/tickets
      await new Promise((r) => setTimeout(r, 700));
      Alert.alert('', t('contactUs.success'));
      navigation.goBack();
    } catch {
      Alert.alert('Failed', 'Could not send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Contact method handlers ───────────────────────────────
  const openEmail = () => {
    Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject || 'SwipeKlin Support')}`,
    );
  };
  const openPhone = () => Linking.openURL(`tel:${SUPPORT_PHONE}`);
  const openWhatsApp = () =>
    Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}`);

  // ── Contact method row ────────────────────────────────────
  const ContactRow = ({
    icon,
    label,
    value,
    onPress,
    iconColor,
    isLast,
  }: {
    icon: any;
    label: string;
    value: string;
    onPress: () => void;
    iconColor?: string;
    isLast?: boolean;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: colors.divider,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radius.md ?? 8,
          backgroundColor: `${iconColor ?? colors.primary}14`,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: spacing.md,
        }}
      >
        <Feather
          name={icon}
          size={16}
          color={iconColor ?? colors.primary}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        <Text variant="body" style={{ marginTop: 2 }}>
          {value}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );

  return (
    <Screen padded={false}>
      {/* ── Header ──────────────────────────────────────── */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('contactUs.title')}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Intro ─────────────────────────────────────── */}
        <View
          style={{
            padding: spacing.md,
            borderRadius: radius.md ?? 12,
            backgroundColor: `${colors.primary}0A`,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <Feather name="clock" size={18} color={colors.primary} />
          <Text
            variant="bodySmall"
            color="textSecondary"
            style={{ flex: 1, marginLeft: spacing.sm }}
          >
            {t('contactUs.intro')}
          </Text>
        </View>

        {/* ── Contact methods ────────────────────────────── */}
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginLeft: spacing.sm,
              marginBottom: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontSize: 11,
            }}
          >
            Reach us
          </Text>
          <Card>
            <ContactRow
              icon="mail"
              label="Email"
              value={SUPPORT_EMAIL}
              onPress={openEmail}
            />
            <ContactRow
              icon="phone"
              label="Phone"
              value={SUPPORT_PHONE}
              onPress={openPhone}
            />
            <ContactRow
              icon="message-circle"
              label="WhatsApp"
              value="Chat with us"
              onPress={openWhatsApp}
              iconColor="#25D366"
              isLast
            />
          </Card>
        </View>

        {/* ── Form ───────────────────────────────────────── */}
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginTop: spacing.sm,
              marginLeft: spacing.sm,
              marginBottom: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              fontSize: 11,
            }}
          >
            Send a message
          </Text>

          <View style={{ gap: spacing.md }}>
            <Input
              label={t('contactUs.message_title_label')}
              placeholder={t('contactUs.message_title_placeholder')}
              value={subject}
              onChangeText={setSubject}
              error={errors.subject}
            />

            {/* Quick subject chips */}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 6,
              }}
            >
              {QUICK_SUBJECTS.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => setSubject(s)}
                  activeOpacity={0.8}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor:
                      subject === s ? colors.primary : colors.border,
                    backgroundColor:
                      subject === s ? `${colors.primary}14` : colors.surface,
                  }}
                >
                  <Text
                    variant="caption"
                    style={{
                      color:
                        subject === s ? colors.primary : colors.textSecondary,
                      fontWeight: subject === s ? '600' : '400',
                    }}
                  >
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View>
              <Input
                label={t('contactUs.message_label')}
                placeholder={t('contactUs.message_placeholder')}
                value={message}
                onChangeText={(v) => {
                  if (v.length <= MESSAGE_MAX) setMessage(v);
                }}
                multiline
                error={errors.message}
                style={{ minHeight: 120, textAlignVertical: 'top' }}
              />
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginTop: 4,
                  paddingHorizontal: 4,
                }}
              >
                <View />
                <Text
                  variant="caption"
                  color={
                    message.length > MESSAGE_MAX * 0.9
                      ? 'danger'
                      : 'textMuted'
                  }
                  style={{ fontSize: 11 }}
                >
                  {message.length}/{MESSAGE_MAX}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Submit ─────────────────────────────────────── */}
        <Button
          label={submitting ? 'Sending…' : t('contactUs.submit')}
          onPress={submit}
          size="lg"
          disabled={submitting}
          loading={submitting}
          style={{ marginTop: spacing.sm }}
        />

        {/* ── Footer note ────────────────────────────────── */}
        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          We typically reply within 24 hours.
        </Text>
      </ScrollView>
    </Screen>
  );
}