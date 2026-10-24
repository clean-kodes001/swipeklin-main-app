// src/components/Profile/ProfileScreen.tsx
import React, { useEffect, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Animated, Easing } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text, Screen, AppBar, Card, Avatar, Divider } from '../../ui';
import { mockUser } from '../../domain/mocks/mockUser';
import { logout } from '../../state/slices/userSlice';
import { storage, KEYS } from '../../lib/storage';
import type { RootState } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/ProfileStack';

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

  const user = useSelector((s: RootState) => s.user.user) ?? mockUser;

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

  const handleLogout = () => {
    Alert.alert(t('profile.menu.logout'), t('profile.logout.confirm'), [
      { text: t('common.no'), style: 'cancel' },
      {
        text: t('common.yes'),
        style: 'destructive',
        onPress: async () => {
          await storage.remove(KEYS.ACCESS_TOKEN);
          dispatch(logout());
        },
      },
    ]);
  };

  return (
    <Screen padded={false}>
      {/* ── Header: back button ─────────────────────────── */}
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
                <Avatar
                  name={`${user.firstName} ${user.lastName}`}
                  uri={user.avatar}
                  size={64}
                />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text variant="h3">
                    {user.firstName} {user.lastName}
                  </Text>
                  <Text variant="bodySmall" color="textSecondary" numberOfLines={1}>
                    {user.email}
                  </Text>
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

              {/* Quick stats row */}
              <View
                style={{
                  flexDirection: 'row',
                  marginTop: spacing.md,
                  paddingTop: spacing.md,
                  borderTopWidth: 1,
                  borderTopColor: colors.divider,
                }}
              >
                <Stat
                  label="Bookings"
                  value={String((user as any).totalBookings ?? 0)}
                />
                <View style={{ width: 1, backgroundColor: colors.divider }} />
                <Stat
                  label="Rating"
                  value={`★ ${((user as any).rating ?? 5).toFixed(1)}`}
                />
                <View style={{ width: 1, backgroundColor: colors.divider }} />
                <Stat
                  label="Member since"
                  value={(user as any).joinedYear ?? '2024'}
                />
              </View>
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
            onPress={() => navigation.navigate('DeleteAccount')}
          />
          <Divider />
          <MenuItem
            icon="log-out"
            label={t('profile.menu.logout')}
            destructive
            onPress={handleLogout}
          />
        </Section>

        {/* ── App version footer ──────────────────────────── */}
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

// ── Stat sub-component ────────────────────────────────────
const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const { theme } = useTheme();
  const { spacing } = theme;
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text variant="title" style={{ fontSize: 16 }}>
        {value}
      </Text>
      <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
        {label}
      </Text>
    </View>
  );
};