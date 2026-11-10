// src/components/Profile/ProfileScreen.tsx
import React, { useEffect, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Animated, Easing, Platform, Linking } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text, Screen, AppBar, Card, Avatar, Divider } from '../../ui';
import { logout } from '../../state/slices/userSlice';
import { storage, KEYS } from '../../lib/storage';
import type { RootState } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ProfileHome'>;

// ── Menu item ─────────────────────────────────────────────
const MenuItem: React.FC<{
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  badge?: string;
}> = ({ icon, label, onPress, destructive, badge }) => {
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
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: destructive
            ? `${colors.danger ?? '#EF4444'}14`
            : colors.surfaceMuted ?? '#F3F4F6',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather
          name={icon}
          size={16}
          color={destructive ? colors.danger ?? '#EF4444' : colors.textSecondary}
        />
      </View>
      <Text
        variant="body"
        color={destructive ? 'danger' : 'textPrimary'}
        style={{ flex: 1 }}
      >
        {label}
      </Text>
      {badge && (
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 10,
            backgroundColor: `${colors.primary}14`,
            marginRight: spacing.sm,
          }}
        >
          <Text variant="caption" color="primary" style={{ fontSize: 11, fontWeight: '600' }}>
            {badge}
          </Text>
        </View>
      )}
      <Feather name="chevron-right" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
};

// ── Section wrapper ───────────────────────────────────────
const Section: React.FC<{
  title: string;
  children: React.ReactNode;
  delay: number;
}> = ({ title, children, delay }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 360,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, opacity, translateY]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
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
        {title}
      </Text>
      <Card>{children}</Card>
    </Animated.View>
  );
};

export default function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  // Real user from the store — never fall back to mockUser
  const user: any = useSelector((s: RootState) => s.user.user);

  // Hero card entrance
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroTranslate = useRef(new Animated.Value(16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(heroTranslate, {
        toValue: 0,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [heroOpacity, heroTranslate]);

  // ── Normalized fields (backend uses snake_case) ──────────
  const firstName = user?.first_name ?? '';
  const lastName = user?.last_name ?? '';
  const fullName = `${firstName} ${lastName}`.trim();
  const email = user?.email ?? '';
  const phone = user?.phone ?? '';
  const address = user?.address ?? '';
  const postalCode = user?.postal_code ?? '';
  const avatarUri = user?.avatar_url ?? user?.avatar ?? undefined;

  // If the backend hasn't returned yet, show a neutral placeholder
  const displayName = fullName || t('profile.unknown_user', { defaultValue: 'Your name' });

  const handleLogout = () => {
  Alert.alert(t('profile.menu.logout'), t('profile.logout.confirm'), [
    { text: t('common.no'), style: 'cancel' },
    {
      text: t('common.yes'),
      style: 'destructive',
      onPress: async () => {
        await storage.remove(KEYS.ACCESS_TOKEN);
        await storage.remove(KEYS.USER);
        await storage.remove(KEYS.IS_LOGGED_IN);
        await AsyncStorage.removeItem('user').catch(() => {});
        await AsyncStorage.removeItem('is_logged_in').catch(() => {});
        dispatch(logout());
      },
    },
  ]);
};

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.title')}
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
        {/* ── Hero profile card ───────────────────────────── */}
        <Animated.View
          style={{ opacity: heroOpacity, transform: [{ translateY: heroTranslate }] }}
        >
          <Card>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('EditProfile')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Avatar name={displayName} uri={avatarUri} size={64} />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text variant="h3" numberOfLines={1}>
                    {displayName}
                  </Text>
                  {email ? (
                    <Text
                      variant="bodySmall"
                      color="textSecondary"
                      numberOfLines={1}
                    >
                      {email}
                    </Text>
                  ) : null}
                  {phone ? (
                    <Text
                      variant="caption"
                      color="textMuted"
                      numberOfLines={1}
                      style={{ marginTop: 2 }}
                    >
                      {phone}
                    </Text>
                  ) : null}
                </View>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: `${colors.primary}14`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name="edit-2" size={16} color={colors.primary} />
                </View>
              </View>

              {/* Address row — only when present */}
              {address ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 6,
                    marginTop: spacing.md,
                    paddingTop: spacing.md,
                    borderTopWidth: 1,
                    borderTopColor: colors.divider,
                  }}
                >
                  <Feather
                    name="map-pin"
                    size={13}
                    color={colors.textMuted}
                    style={{ marginTop: 2 }}
                  />
                  <Text
                    variant="caption"
                    color="textSecondary"
                    numberOfLines={2}
                    style={{ flex: 1 }}
                  >
                    {address}
                    {postalCode ? ` · ${postalCode}` : ''}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </Card>
        </Animated.View>

        {/* ── Account ─────────────────────────────────────── */}
        <Section title="Account" delay={80}>
          <MenuItem
            icon="user"
            label={t('profile.menu.personal_info')}
            onPress={() => navigation.navigate('EditProfile')}
          />
          <Divider />
          <MenuItem
            icon="credit-card"
            label={t('profile.menu.payment_methods')}
            onPress={() => navigation.getParent()?.navigate('PaymentMethod')}
          />
          <Divider />
          <MenuItem
            icon="clock"
            label={t('profile.menu.history')}
            onPress={() =>
              navigation.getParent()?.navigate('Tabs', { screen: 'History' })
            }
          />
          <Divider />
          <MenuItem
            icon="settings"
            label={t('profile.settings')}
            onPress={() => navigation.navigate('Settings')}
          />
        </Section>

        {/* ── More ────────────────────────────────────────── */}
        <Section title="More" delay={160}>
          <MenuItem
            icon="mail"
            label={t('profile.menu.contact_us')}
            onPress={() => navigation.navigate('ContactUs')}
          />
          <Divider />
          <MenuItem
            icon="user-plus"
            label={t('profile.menu.invite_friends')}
            badge="Reward"
            onPress={() => navigation.navigate('InviteFriends')}
          />
        </Section>

        {/* ── Danger zone ─────────────────────────────────── */}
        <Section title="Danger zone" delay={240}>
          <MenuItem
            icon="trash-2"
            label={t('profile.menu.delete_account')}
            destructive
              onPress={() => {
                if (Platform.OS === 'web') {
                  if (
                    typeof window !== 'undefined' &&
                    window.confirm(
                      t('profile.delete_account_confirm'),
                    )
                  ) {
                    window.location.href = 'https://swipeklin.com/data-safety';
                  }
                } else {
                  Alert.alert(
                    t('profile.delete_account_title'),
                    t('profile.delete_account_confirm'),
                    [
                      {
                        text: t('common.cancel'),
                        style: 'cancel',
                      },
                      {
                        text: t('profile.delete_account_proceed'),
                        onPress: () => {
                          Linking.openURL('https://swipeklin.com/data-safety');
                        },
                      },
                    ],
                  );
                }
              }}
              style={{
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                width: '100%',
                backgroundColor: '#fff',
                paddingVertical: 16,
                paddingHorizontal: 20,
                borderRadius: 12,
                marginTop: 12,
              }}
          />
          <Divider />
          <MenuItem
            icon="log-out"
            label={t('profile.menu.logout')}
            destructive
            onPress={handleLogout}
          />
        </Section>

        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          SwipeKlin · v1.0.0
        </Text>
      </ScrollView>
    </Screen>
  );
}