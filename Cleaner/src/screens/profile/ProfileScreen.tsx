// src/screens/profile/ProfileScreen.tsx
import React, { useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import {
  Text,
  Screen,
  Card,
  Avatar,
  Divider,
  Pill,
  Button,
  AppBar,
} from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ProfileHome'>;

interface MenuRowProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  badge?: string;
  isLast?: boolean;
}

const MenuRow: React.FC<MenuRowProps> = ({
  icon,
  label,
  onPress,
  destructive,
  badge,
  isLast,
}) => {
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
            backgroundColor: destructive
              ? `${colors.danger}14`
              : colors.surfaceMuted,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather
            name={icon}
            size={16}
            color={destructive ? colors.danger : colors.textSecondary}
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
              marginRight: spacing.xs,
            }}
          >
            <Text variant="caption" color="primary" style={{ fontSize: 11, fontWeight: '600' }}>
              {badge}
            </Text>
          </View>
        )}
        <Feather name="chevron-right" size={18} color={colors.textMuted} />
      </TouchableOpacity>
      {!isLast && <Divider />}
    </>
  );
};

export default function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const user = useSelector((s: RootState) => s.user.user);
  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);

  const isJobActive = useMemo(
    () => !!acceptedClean && [1, 3, 4].includes(acceptedClean.status as number),
    [acceptedClean],
  );

  const fullName = user?.name || `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim() || 'Cleaner';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handleLogout = () => {
    Alert.alert(
      t('profile.logout.title', { defaultValue: 'Log out?' }),
      t('profile.logout.confirm', { defaultValue: 'You will need to log in again to receive cleaning requests.' }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('profile.logout.proceed', { defaultValue: 'Log out' }),
          style: 'destructive',
          onPress: () => dispatch({ type: 'user/logout' }),
        },
      ],
    );
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.title', { defaultValue: 'Profile' })}
          onBack={undefined}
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
        {/* ── Hero card ─────────────────────────────────── */}
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar name={fullName} uri={user?.avatar ?? undefined} size={64} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <Text variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {fullName}
                </Text>
                {user?.online === 1 && isJobActive && (
                  <Pill
                    label={t('profile.onJob', { defaultValue: 'On job' })}
                    tone="success"
                  />
                )}
              </View>
              <Text variant="bodySmall" color="textSecondary" numberOfLines={1}>
                {user?.email}
              </Text>
              {user?.rating != null && (
                <Text variant="caption" color="textMuted" style={{ marginTop: 2 }}>
                  ★ {user.rating.toFixed(1)} · {t('profile.rating', { defaultValue: 'rating' })}
                </Text>
              )}
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              marginTop: spacing.md,
              paddingTop: spacing.md,
              borderTopWidth: 1,
              borderTopColor: colors.divider,
              gap: spacing.sm,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="textMuted">
                {t('profile.availability', { defaultValue: 'Availability' })}
              </Text>
              <Text variant="title" style={{ marginTop: 2 }}>
                {user?.online === 1
                  ? t('profile.online', { defaultValue: 'Online' })
                  : t('profile.offline', { defaultValue: 'Offline' })}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="textMuted">
                {t('profile.radius', { defaultValue: 'Work radius' })}
              </Text>
              <Text variant="title" style={{ marginTop: 2 }}>
                {user?.distance ? `${user.distance} km` : '—'}
              </Text>
            </View>
          </View>

          <Button
            label={t('profile.editProfile', { defaultValue: 'Edit profile' })}
            variant="outline"
            size="sm"
            onPress={() => navigation.navigate('ProfileInfo')}
            style={{ marginTop: spacing.md }}
          />
        </Card>

        {/* ── Account ─────────────────────────────────── */}
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginBottom: spacing.sm,
              marginLeft: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {t('profile.section.account', { defaultValue: 'Account' })}
          </Text>
          <Card>
            <MenuRow
              icon="user"
              label={t('profile.menu.personal', { defaultValue: 'Personal information' })}
              onPress={() => navigation.navigate('ProfileInfo')}
            />
            <MenuRow
              icon="file-text"
              label={t('profile.menu.documents', { defaultValue: 'Documents' })}
              onPress={() => navigation.navigate('UpdateDocuments')}
            />
            <MenuRow
              icon="key"
              label={t('profile.menu.password', { defaultValue: 'Change password' })}
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <MenuRow
              icon="settings"
              label={t('profile.menu.settings', { defaultValue: 'Settings' })}
              onPress={() => navigation.navigate('Settings')}
              isLast
            />
          </Card>
        </View>

        {/* ── More ────────────────────────────────────── */}
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginBottom: spacing.sm,
              marginLeft: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {t('profile.section.more', { defaultValue: 'More' })}
          </Text>
          <Card>
            <MenuRow
              icon="mail"
              label={t('profile.menu.contact', { defaultValue: 'Contact us' })}
              onPress={() => navigation.navigate('ContactUs')}
            />
            <MenuRow
              icon="user-plus"
              label={t('profile.menu.invite', { defaultValue: 'Invite friends' })}
              badge={t('profile.menu.inviteBadge', { defaultValue: 'Reward' })}
              onPress={() => navigation.navigate('InviteFriends')}
              isLast
            />
          </Card>
        </View>

        {/* ── Danger zone ─────────────────────────────── */}
        <View>
          <Text
            variant="caption"
            color="textMuted"
            style={{
              marginBottom: spacing.sm,
              marginLeft: spacing.sm,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {t('profile.section.danger', { defaultValue: 'Danger zone' })}
          </Text>
          <Card>
            <MenuRow
              icon="trash-2"
              label={t('profile.menu.delete', { defaultValue: 'Delete account' })}
              destructive
              onPress={() => navigation.navigate('DeleteAccount')}
            />
            <MenuRow
              icon="log-out"
              label={t('profile.menu.logout', { defaultValue: 'Log out' })}
              destructive
              onPress={handleLogout}
              isLast
            />
          </Card>
        </View>

        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          SwipeKlin Cleaner · v1.0.0
        </Text>
      </ScrollView>
    </Screen>
  );
}