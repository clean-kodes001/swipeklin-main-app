// src/screens/profile/SettingsScreen.tsx
import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Switch, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Divider, Chip } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Settings'>;

const URLS = {
  terms:   'https://swipeklin.com/pages/terms-of-use',
  privacy: 'https://swipeklin.com/pages/privacy-policy',
  about:   'https://swipeklin.com',
};

interface ChevronRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
  isLast?: boolean;
}

const ChevronRow: React.FC<ChevronRowProps> = ({ icon, label, value, onPress, isLast }) => {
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
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: `${colors.primary}0F`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name={icon} size={16} color={colors.primary} />
        </View>
        <Text variant="body" style={{ flex: 1 }}>{label}</Text>
        {value && (
          <Text variant="bodySmall" color="textMuted" numberOfLines={1} style={{ marginRight: 4 }}>
            {value}
          </Text>
        )}
        <Feather name="chevron-right" size={18} color={colors.textMuted} />
      </TouchableOpacity>
      {!isLast && <Divider />}
    </>
  );
};

interface ToggleRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  isLast?: boolean;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ icon, label, description, value, onChange, isLast }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.md }}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: `${colors.primary}0F`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name={icon} size={16} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="body">{label}</Text>
          {description && (
            <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
              {description}
            </Text>
          )}
        </View>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>
      {!isLast && <Divider />}
    </>
  );
};

export default function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme, preference, setPreference } = useTheme();
  const { t, language, i18n } = useAppTranslation();
  const { colors, spacing } = theme;

  const [push, setPush] = useState(true);
  const [email, setEmail] = useState(false);
  const [sms, setSms] = useState(false);

  const openLink = (url: string) =>
    Linking.openURL(url).catch(() => {});

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('settings.title', { defaultValue: 'Settings' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {/* Appearance */}
        <View>
          <Text variant="caption" color="textMuted" style={{ marginBottom: spacing.sm, marginLeft: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {t('settings.appearance', { defaultValue: 'Appearance' })}
          </Text>
          <Card>
            <View style={{ flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm }}>
              {(['light', 'dark', 'system'] as const).map((p) => (
                <Chip
                  key={p}
                  label={t(`theme.${p}`, { defaultValue: p })}
                  selected={preference === p}
                  onPress={() => setPreference(p)}
                />
              ))}
            </View>
          </Card>
        </View>

        {/* Language */}
        <View>
          <Text variant="caption" color="textMuted" style={{ marginBottom: spacing.sm, marginLeft: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {t('settings.language', { defaultValue: 'Language' })}
          </Text>
          <Card>
            <View style={{ flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm }}>
              {(['en', 'fr'] as const).map((lang) => (
                <Chip
                  key={lang}
                  label={lang.toUpperCase()}
                  selected={language === lang}
                  onPress={() => i18n.changeLanguage(lang)}
                />
              ))}
            </View>
          </Card>
        </View>

        {/* Notifications */}
        <View>
          <Text variant="caption" color="textMuted" style={{ marginBottom: spacing.sm, marginLeft: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {t('settings.notifications', { defaultValue: 'Notifications' })}
          </Text>
          <Card>
            <ToggleRow
              icon="bell"
              label={t('settings.push', { defaultValue: 'Push notifications' })}
              description={t('settings.pushDesc', { defaultValue: 'Booking updates, cleaner arrival' })}
              value={push}
              onChange={setPush}
            />
            <ToggleRow
              icon="mail"
              label={t('settings.email', { defaultValue: 'Email notifications' })}
              description={t('settings.emailDesc', { defaultValue: 'Receipts and promotions' })}
              value={email}
              onChange={setEmail}
            />
            <ToggleRow
              icon="message-square"
              label={t('settings.sms', { defaultValue: 'SMS reminders' })}
              value={sms}
              onChange={setSms}
              isLast
            />
          </Card>
        </View>

        {/* Security & Legal */}
        <View>
          <Text variant="caption" color="textMuted" style={{ marginBottom: spacing.sm, marginLeft: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {t('settings.security', { defaultValue: 'Security & legal' })}
          </Text>
          <Card>
            <ChevronRow
              icon="key"
              label={t('profile.changePasswordTitle', { defaultValue: 'Change password' })}
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <ChevronRow
              icon="shield"
              label={t('settings.privacy', { defaultValue: 'Privacy policy' })}
              onPress={() => openLink(URLS.privacy)}
            />
            <ChevronRow
              icon="file-text"
              label={t('settings.terms', { defaultValue: 'Terms of use' })}
              onPress={() => openLink(URLS.terms)}
            />
            <ChevronRow
              icon="globe"
              label={t('settings.about', { defaultValue: 'About SwipeKlin' })}
              onPress={() => openLink(URLS.about)}
              isLast
            />
          </Card>
        </View>

        <Text variant="caption" color="textMuted" align="center" style={{ marginTop: spacing.md }}>
          {t('settings.version', { defaultValue: 'Version {{version}}', version: '1.0.0' })}
        </Text>
      </ScrollView>
    </Screen>
  );
}