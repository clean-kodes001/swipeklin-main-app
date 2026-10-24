// src/components/Profile/SettingsScreen.tsx
import React, { useState } from 'react';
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

import { useTheme } from '../../theme';
import {
  useAppTranslation,
  changeLanguage,
  AppLanguage,
  SUPPORTED_LANGUAGES,
  LANGUAGE_LABELS,
} from '../../i18n';
import { Text, Screen, AppBar, Card, Divider, Modal, Button } from '../../ui';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Settings'>;

const URLS = {
  about: 'https://swipeklin.com/pages/about-us',
  support: 'https://swipeklin.com/pages/support',
  privacy: 'https://swipeklin.com/pages/privacy-policy',
  terms: 'https://swipeklin.com/pages/terms-of-use',
  website: 'https://swipeklin.com',
} as const;

// ── Row types ─────────────────────────────────────────────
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

const ToggleRow: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}> = ({ icon, label, description, value, onChange }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  return (
    <View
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
  );
};

// ── Screen ────────────────────────────────────────────────
export default function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const { theme, preference, setPreference } = useTheme();
  const { t, language } = useAppTranslation();
  const { colors, spacing } = theme;

  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [smsEnabled, setSmsEnabled] = useState(false);

  const appearanceLabel =
    preference === 'system'
      ? t('theme.system')
      : preference === 'dark'
        ? t('theme.dark')
        : t('theme.light');

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() =>
      Alert.alert('Error', 'Could not open link.'),
    );
  };

  return (
    <Screen padded={false}>
      {/* ── Header ──────────────────────────────────────── */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('settings.title')}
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
        {/* ── Appearance & Language ───────────────────────── */}
        <View>
          <SectionLabel>{t('settings.appearance')}</SectionLabel>
          <Card>
            <ChevronRow
              icon="sun"
              label={t('settings.appearance')}
              value={appearanceLabel}
              onPress={() => setAppearanceOpen(true)}
            />
            <Divider />
            <ChevronRow
              icon="globe"
              label={t('settings.language')}
              value={LANGUAGE_LABELS[language]}
              onPress={() => setLanguageOpen(true)}
            />
          </Card>
        </View>

        {/* ── Notifications ───────────────────────────────── */}
        <View>
          <SectionLabel>{t('settings.notifications')}</SectionLabel>
          <Card>
            <ToggleRow
              icon="bell"
              label="Push notifications"
              description="Booking updates, cleaner arrival"
              value={pushEnabled}
              onChange={setPushEnabled}
            />
            <Divider />
            <ToggleRow
              icon="mail"
              label="Email notifications"
              description="Receipts and promotions"
              value={emailEnabled}
              onChange={setEmailEnabled}
            />
            <Divider />
            <ToggleRow
              icon="message-square"
              label="SMS reminders"
              description="Text reminders before your clean"
              value={smsEnabled}
              onChange={setSmsEnabled}
            />
          </Card>
        </View>

        {/* ── Security ────────────────────────────────────── */}
        <View>
          <SectionLabel>Security</SectionLabel>
          <Card>
            <ChevronRow
              icon="key"
              label="Change Password"
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <Divider />
            <ChevronRow
              icon="shield"
              label={t('settings.privacy')}
              onPress={() => setPrivacyOpen(true)}
            />
            <Divider />
            <ChevronRow
              icon="file-text"
              label="Terms of Use"
              onPress={() => openLink(URLS.terms)}
            />
            <Divider />
            <ChevronRow
              icon="lock"
              label="Privacy Policy"
              onPress={() => openLink(URLS.privacy)}
            />
          </Card>
        </View>

        {/* ── Support & Company ───────────────────────────── */}
        <View>
          <SectionLabel>Support & Company</SectionLabel>
          <Card>
            <ChevronRow
              icon="help-circle"
              label="Help Center"
              onPress={() => openLink(URLS.support)}
            />
            <Divider />
            <ChevronRow
              icon="mail"
              label="Contact Us"
              onPress={() => navigation.navigate('ContactUs')}
            />
            <Divider />
            <ChevronRow
              icon="globe"
              label="About SwipeKlin"
              onPress={() => openLink(URLS.about)}
            />
          </Card>
        </View>

        {/* ── Version footer ──────────────────────────────── */}
        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.md }}
        >
          {t('settings.version', { version: '1.0.0' })}
        </Text>
      </ScrollView>

      {/* ── Appearance picker ────────────────────────────── */}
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
          {t('settings.appearance')}
        </Text>
        {(['light', 'dark', 'system'] as const).map((p, i, arr) => {
          const active = preference === p;
          const desc =
            p === 'light'
              ? 'Always use light theme'
              : p === 'dark'
                ? 'Always use dark theme'
                : 'Follow device settings';
          return (
            <View key={p}>
              <TouchableOpacity
                onPress={() => {
                  setPreference(p);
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
                    name={
                      p === 'light'
                        ? 'sun'
                        : p === 'dark'
                          ? 'moon'
                          : 'smartphone'
                    }
                    size={18}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    variant="body"
                    color={active ? 'primary' : 'textPrimary'}
                  >
                    {t(`theme.${p}`)}
                  </Text>
                  <Text
                    variant="caption"
                    color="textMuted"
                    style={{ marginTop: 2 }}
                  >
                    {desc}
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
          label={t('common.close')}
          variant="ghost"
          onPress={() => setAppearanceOpen(false)}
          style={{ marginTop: spacing.md }}
        />
      </Modal>

      {/* ── Language picker ──────────────────────────────── */}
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
          {t('settings.language')}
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
          label={t('common.close')}
          variant="ghost"
          onPress={() => setLanguageOpen(false)}
          style={{ marginTop: spacing.md }}
        />
      </Modal>

      {/* ── Privacy modal ────────────────────────────────── */}
      <Modal
        statusBarTranslucent
        visible={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        variant="sheet"
      >
        <View
          style={{
            alignItems: 'center',
            marginBottom: spacing.md,
          }}
        >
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
          {t('settings.privacy')}
        </Text>
        <Text
          variant="bodySmall"
          color="textSecondary"
          align="center"
          style={{ marginBottom: spacing.lg }}
        >
          Your data is safe with us. We only use your information to provide
          cleaning services and improve the experience.
        </Text>

        {[
          {
            icon: 'lock',
            title: 'Secure',
            body: 'Encrypted in transit with strict access controls.',
          },
          {
            icon: 'eye-off',
            title: 'Private',
            body: 'We never sell your personal information.',
          },
          {
            icon: 'check-circle',
            title: 'Compliant',
            body: 'PIPEDA, CASL, and Saskatchewan privacy law.',
          },
        ].map((item, i, arr) => (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              gap: spacing.md,
              paddingVertical: spacing.sm,
              borderBottomWidth: i < arr.length - 1 ? 1 : 0,
              borderBottomColor: colors.divider,
            }}
          >
            <Feather
              name={item.icon as any}
              size={18}
              color={colors.primary}
              style={{ marginTop: 2 }}
            />
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontWeight: '600' }}>
                {item.title}
              </Text>
              <Text
                variant="caption"
                color="textSecondary"
                style={{ marginTop: 2 }}
              >
                {item.body}
              </Text>
            </View>
          </View>
        ))}

        <Button
          label="Read full policy"
          variant="outline"
          onPress={() => openLink(URLS.privacy)}
          style={{ marginTop: spacing.md }}
        />
        <Button
          label={t('common.close')}
          variant="ghost"
          onPress={() => setPrivacyOpen(false)}
          style={{ marginTop: spacing.sm }}
        />
      </Modal>
    </Screen>
  );
}

// ── Section label ─────────────────────────────────────────
const SectionLabel: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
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