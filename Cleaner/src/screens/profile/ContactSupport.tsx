// src/screens/profile/ContactSupport.tsx
import React from 'react';
import { View, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Divider } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ContactSupport'>;

const SUPPORT_EMAIL = 'support@swipeklin.com';
const SUPPORT_PHONE = '+13065550100';
const SUPPORT_WHATSAPP = '13065550100';

interface ContactRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  onPress: () => void;
  iconColor?: string;
  isLast?: boolean;
}

const ContactRow: React.FC<ContactRowProps> = ({ icon, label, value, onPress, iconColor, isLast }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.75}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: spacing.md,
          gap: spacing.md,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: `${iconColor ?? colors.primary}14`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name={icon} size={16} color={iconColor ?? colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="textMuted">{label}</Text>
          <Text variant="body" style={{ marginTop: 1 }}>{value}</Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.textMuted} />
      </TouchableOpacity>
      {!isLast && <Divider />}
    </>
  );
};

export default function ContactSupportScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { spacing } = theme;

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.contactSupport', { defaultValue: 'Contact support' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        <Text
          variant="body"
          color="textSecondary"
          style={{ lineHeight: 22, marginBottom: spacing.sm }}
        >
          {t('profile.contactSupportIntro', {
            defaultValue: 'Choose how you would like to reach our team.',
          })}
        </Text>

        <Card>
          <ContactRow
            icon="mail"
            label={t('profile.email', { defaultValue: 'Email' })}
            value={SUPPORT_EMAIL}
            onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
          />
          <ContactRow
            icon="phone"
            label={t('profile.phone', { defaultValue: 'Phone' })}
            value={SUPPORT_PHONE}
            onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE}`)}
          />
          <ContactRow
            icon="message-circle"
            label={t('profile.whatsapp', { defaultValue: 'WhatsApp' })}
            value={t('profile.chatWithUs', { defaultValue: 'Chat with us' })}
            onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}`)}
            iconColor="#25D366"
            isLast
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}