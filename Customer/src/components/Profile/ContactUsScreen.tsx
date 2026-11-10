// Customer/src/components/Profile/ContactUsScreen.tsx
import React, { useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  Linking,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { Text, Button, Input, Screen, AppBar, Card } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { contactUs } from '../../state/actions/profile/contactUs';
import { processError } from '../../lib/feedback/processError';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ContactUs'>;

const SUPPORT_EMAIL = 'info@swipeklin.com';
const SUPPORT_INSTAGRAM_URL = 'https://www.instagram.com/swipeklin';
const SUPPORT_INSTAGRAM_HANDLE = '@swipeklin';

const MESSAGE_MAX = 500;

export default function ContactUsScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const uiPending = useSelector((s: RootState) => s.ui.pending);

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const QUICK_SUBJECTS = useMemo(
    () => [
      t('contact_us.quick_subjects.booking', {
        defaultValue: 'Booking issue',
      }),
      t('contact_us.quick_subjects.payment', {
        defaultValue: 'Payment question',
      }),
      t('contact_us.quick_subjects.cleaner', {
        defaultValue: 'Cleaner feedback',
      }),
      t('contact_us.quick_subjects.account', {
        defaultValue: 'Account help',
      }),
    ],
    [t],
  );

  const validate = () => {
    const next: Record<string, string> = {};
    if (!subject.trim())
      next.subject = t('contact_us.validation.required', {
        defaultValue: 'This field is required.',
      });
    if (!message.trim())
      next.message = t('contact_us.validation.required', {
        defaultValue: 'This field is required.',
      });
    if (message.length > MESSAGE_MAX)
      next.message = t('contact_us.validation.too_long', {
        length: message.length,
        max: MESSAGE_MAX,
        defaultValue: 'Message is too long ({{length}}/{{max}}).',
      });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    try {
      await dispatch(
        contactUs({
          payload: { message_title: subject, message },
          callBack: () => {
            setSubject('');
            setMessage('');
            navigation.goBack();
          },
        }),
      ).unwrap();
    } catch (err) {
      processError(err);
    }
  };

  const openEmail = () => {
    Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
        subject ||
          t('contact_us.email_default_subject', {
            defaultValue: 'SwipeKlin Support',
          }),
      )}`,
    );
  };

  const openInstagram = () => Linking.openURL(SUPPORT_INSTAGRAM_URL);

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
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('contactUs.title', { defaultValue: 'Contact Us' })}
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
            {t('contactUs.intro', {
              defaultValue:
                "We usually reply within 24 hours. Send us a message and we'll get back to you.",
            })}
          </Text>
        </View>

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
            {t('contact_us.reach_us', { defaultValue: 'Reach us' })}
          </Text>
          <Card>
            <ContactRow
              icon="mail"
              label={t('contact_us.labels.email', { defaultValue: 'Email' })}
              value={SUPPORT_EMAIL}
              onPress={openEmail}
            />
            <ContactRow
              icon="instagram"
              label={t('contact_us.labels.instagram', {
                defaultValue: 'Instagram',
              })}
              value={SUPPORT_INSTAGRAM_HANDLE}
              onPress={openInstagram}
              iconColor="#E1306C"
              isLast
            />
          </Card>
        </View>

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
            {t('contact_us.send_a_message', {
              defaultValue: 'Send a message',
            })}
          </Text>

          <View style={{ gap: spacing.md }}>
            <Input
              label={t('contactUs.message_title_label', {
                defaultValue: 'Message title',
              })}
              placeholder={t('contactUs.message_title_placeholder', {
                defaultValue: 'What is this about?',
              })}
              value={subject}
              onChangeText={setSubject}
              error={errors.subject}
            />

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {QUICK_SUBJECTS.map(s => (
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
                label={t('contactUs.message_label', {
                  defaultValue: 'Message',
                })}
                placeholder={t('contactUs.message_placeholder', {
                  defaultValue: 'How can we help?',
                })}
                value={message}
                onChangeText={v => {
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
                  {t('contact_us.characters_count', {
                    length: message.length,
                    max: MESSAGE_MAX,
                    defaultValue: '{{length}}/{{max}}',
                  })}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Button
          label={
            uiPending
              ? t('contact_us.sending', { defaultValue: 'Sending…' })
              : t('contactUs.submit', { defaultValue: 'Submit' })
          }
          onPress={submit}
          size="lg"
          disabled={uiPending}
          loading={uiPending}
          style={{ marginTop: spacing.sm }}
        />
      </ScrollView>
    </Screen>
  );
}