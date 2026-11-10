// Customer/src/components/Profile/SettingsScreen.tsx
import React, { useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Switch,
  Linking,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '@theme';
import {
  useAppTranslation,
  changeLanguage,
  AppLanguage,
  SUPPORTED_LANGUAGES,
  LANGUAGE_LABELS,
} from '../../i18n';
import { Text, Screen, AppBar, Card, Divider, Modal, Button } from '@ui';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Settings'>;

const URLS = {
  about: 'https://swipeklin.com/pages/about-us',
  support: 'https://swipeklin.com/pages/support',
  privacy: 'https://swipeklin.com/pages/privacy-policy',
  terms: 'https://swipeklin.com/pages/terms-of-use',
} as const;

const ChevronRow: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
}> = ({ icon, label, value, onPress }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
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
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
      {value && (
        <Text
          variant="bodySmall"
          color="textMuted"
          style={{ marginRight: spacing.xs }}
          numberOfLines={1}
        >
          {value}
        </Text>
      )}
      <Feather name="chevron-right" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
};

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { theme } = useTheme();
  const { spacing } = theme;
  return (
    <Text
      variant="caption"
      color="textMuted"
      style={{
        marginBottom: spacing.sm,
        marginLeft: spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        fontSize: 11,
      }}
    >
      {children}
    </Text>
  );
};

export default function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme, preference, setPreference } = useTheme();
  const { t, language } = useAppTranslation();
  const { colors, spacing } = theme;

  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const appearanceLabel =
    preference === 'system'
      ? t('theme.system', { defaultValue: 'System' })
      : preference === 'dark'
      ? t('theme.dark', { defaultValue: 'Dark' })
      : t('theme.light', { defaultValue: 'Light' });

  const appearanceOptions = useMemo(
    () =>
      (['light', 'dark', 'system'] as const).map(p => ({
        key: p,
        label: t(`theme.${p}`, {
          defaultValue:
            p === 'light' ? 'Light' : p === 'dark' ? 'Dark' : 'System',
        }),
        description:
          p === 'light'
            ? t('settings.appearance_light_desc', {
                defaultValue: 'Always use light theme',
              })
            : p === 'dark'
            ? t('settings.appearance_dark_desc', {
                defaultValue: 'Always use dark theme',
              })
            : t('settings.appearance_system_desc', {
                defaultValue: 'Follow device settings',
              }),
        icon:
          p === 'light'
            ? ('sun' as const)
            : p === 'dark'
            ? ('moon' as const)
            : ('smartphone' as const),
      })),
    [t],
  );

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() =>
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('settings.link_open_failed', {
          defaultValue: 'Could not open link.',
        }),
      ),
    );
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('settings.title', { defaultValue: 'Settings' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <SectionLabel>
            {t('settings.appearance', { defaultValue: 'Appearance' })}
          </SectionLabel>
          <Card>
            <ChevronRow
              icon="sun"
              label={t('settings.appearance', { defaultValue: 'Appearance' })}
              value={appearanceLabel}
              onPress={() => setAppearanceOpen(true)}
            />
            <Divider />
            <ChevronRow
              icon="globe"
              label={t('settings.language', { defaultValue: 'Language' })}
              value={LANGUAGE_LABELS[language]}
              onPress={() => setLanguageOpen(true)}
            />
          </Card>
        </View>

        <View>
          <SectionLabel>
            {t('settings.security_section', { defaultValue: 'Security' })}
          </SectionLabel>
          <Card>
            <ChevronRow
              icon="key"
              label={t('settings.change_password', {
                defaultValue: 'Change Password',
              })}
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <Divider />
            <ChevronRow
              icon="shield"
              label={t('settings.privacy', { defaultValue: 'Privacy' })}
              onPress={() => setPrivacyOpen(true)}
            />
            <Divider />
            <ChevronRow
              icon="file-text"
              label={t('settings.terms_of_use', {
                defaultValue: 'Terms of Use',
              })}
              onPress={() => openLink(URLS.terms)}
            />
            <Divider />
            <ChevronRow
              icon="lock"
              label={t('settings.privacy_policy', {
                defaultValue: 'Privacy Policy',
              })}
              onPress={() => openLink(URLS.privacy)}
            />
          </Card>
        </View>

        <View>
          <SectionLabel>
            {t('settings.support_section', {
              defaultValue: 'Support & Company',
            })}
          </SectionLabel>
          <Card>
            <ChevronRow
              icon="help-circle"
              label={t('settings.help_center', {
                defaultValue: 'Help Center',
              })}
              onPress={() => openLink(URLS.support)}
            />
            <Divider />
            <ChevronRow
              icon="mail"
              label={t('settings.contact_us', {
                defaultValue: 'Contact Us',
              })}
              onPress={() => navigation.navigate('ContactUs')}
            />
            <Divider />
            <ChevronRow
              icon="globe"
              label={t('settings.about_app', {
                defaultValue: 'About SwipeKlin',
              })}
              onPress={() => openLink(URLS.about)}
            />
          </Card>
        </View>

        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.md }}
        >
          {t('settings.version', {
            version: '1.0.0',
            defaultValue: 'Version {{version}}',
          })}
        </Text>
      </ScrollView>

      <Modal
        statusBarTranslucent
        visible={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        variant="sheet"
      >
        <Text
          variant="h3"
          align="center"
          style={{ marginBottom: spacing.lg }}
        >
          {t('settings.appearance', { defaultValue: 'Appearance' })}
        </Text>
        {appearanceOptions.map((opt, i, arr) => {
          const active = preference === opt.key;
          return (
            <View key={opt.key}>
              <TouchableOpacity
                onPress={() => {
                  setPreference(opt.key);
                  setAppearanceOpen(false);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: active
                      ? `${colors.primary}1A`
                      : colors.surfaceMuted ?? '#F3F4F6',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather
                    name={opt.icon}
                    size={18}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    variant="body"
                    color={active ? 'primary' : 'textPrimary'}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ marginTop: 2 }}
                  >
                    {opt.description}
                  </Text>
                </View>
                {active && (
                  <Feather
                    name="check-circle"
                    size={20}
                    color={colors.primary}
                  />
                )}
              </TouchableOpacity>
              {i < arr.length - 1 && <Divider />}
            </View>
          );
        })}
        <Button
          label={t('common.close', { defaultValue: 'Close' })}
          variant="ghost"
          onPress={() => setAppearanceOpen(false)}
          style={{ marginTop: spacing.md }}
        />
      </Modal>

      <Modal
        statusBarTranslucent
        visible={languageOpen}
        onClose={() => setLanguageOpen(false)}
        variant="sheet"
      >
        <Text
          variant="h3"
          align="center"
          style={{ marginBottom: spacing.lg }}
        >
          {t('settings.language', { defaultValue: 'Language' })}
        </Text>
        {SUPPORTED_LANGUAGES.map((l, i, arr) => {
          const active = language === l;
          return (
            <View key={l}>
              <TouchableOpacity
                onPress={async () => {
                  await changeLanguage(l as AppLanguage);
                  setLanguageOpen(false);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: active
                      ? `${colors.primary}1A`
                      : colors.surfaceMuted ?? '#F3F4F6',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text variant="body" style={{ fontWeight: '700' }}>
                    {l.toUpperCase()}
                  </Text>
                </View>
                <Text
                  variant="body"
                  color={active ? 'primary' : 'textPrimary'}
                  style={{ flex: 1 }}
                >
                  {LANGUAGE_LABELS[l]}
                </Text>
                {active && (
                  <Feather
                    name="check-circle"
                    size={20}
                    color={colors.primary}
                  />
                )}
              </TouchableOpacity>
              {i < arr.length - 1 && <Divider />}
            </View>
          );
        })}
        <Button
          label={t('common.close', { defaultValue: 'Close' })}
          variant="ghost"
          onPress={() => setLanguageOpen(false)}
          style={{ marginTop: spacing.md }}
        />
      </Modal>

      <Modal
        statusBarTranslucent
        visible={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        variant="sheet"
      >
        <View style={{ alignItems: 'center', marginBottom: spacing.md }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: `${colors.primary}1A`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Feather name="shield" size={24} color={colors.primary} />
          </View>
        </View>
        <Text
          variant="h3"
          align="center"
          style={{ marginBottom: spacing.sm }}
        >
          {t('settings.privacy', { defaultValue: 'Privacy' })}
        </Text>
        <Text
          variant="bodySmall"
          color="textSecondary"
          align="center"
          style={{ marginBottom: spacing.lg }}
        >
          {t('settings.privacy_body', {
            defaultValue:
              'Your data is safe with us. We only use your information to provide cleaning services and improve the experience.',
          })}
        </Text>

        <Button
          label={t('settings.read_full_policy', {
            defaultValue: 'Read full policy',
          })}
          variant="outline"
          onPress={() => openLink(URLS.privacy)}
          style={{ marginTop: spacing.md }}
        />
        <Button
          label={t('common.close', { defaultValue: 'Close' })}
          variant="ghost"
          onPress={() => setPrivacyOpen(false)}
          style={{ marginTop: spacing.sm }}
        />
      </Modal>
    </Screen>
  );
}