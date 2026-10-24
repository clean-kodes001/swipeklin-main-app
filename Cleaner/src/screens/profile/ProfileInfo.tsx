// src/screens/profile/ProfileInfo.tsx
import React from 'react';
import { View, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Screen, AppBar, Card, Divider, Avatar } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState } from '../../state/store';
import type { ProfileStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'ProfileInfo'>;

interface FieldRow {
  key: string;
  icon: keyof typeof Feather.glyphMap;
  labelKey: string;
  value: string | undefined;
}

export default function ProfileInfoScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const user = useSelector((s: RootState) => s.user.user);

  const fullName =
    user?.name ||
    `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim() ||
    '—';

  const rows: FieldRow[] = [
    {
      key: 'email',
      icon: 'mail',
      labelKey: 'profile.fields.email',
      value: user?.email,
    },
    {
      key: 'phone',
      icon: 'phone',
      labelKey: 'profile.fields.phone',
      value: user?.phone,
    },
    {
      key: 'address',
      icon: 'map-pin',
      labelKey: 'profile.fields.address',
      value: user?.address,
    },
    {
      key: 'distance',
      icon: 'navigation',
      labelKey: 'profile.fields.distance',
      value: user?.distance ? `${user.distance} km` : undefined,
    },
    {
      key: 'name',
      icon: 'user',
      labelKey: 'profile.fields.name',
      value: fullName,
    },
    {
      key: 'gender',
      icon: 'users',
      labelKey: 'profile.fields.gender',
      value: user?.gender,
    },
    {
      key: 'dob',
      icon: 'calendar',
      labelKey: 'profile.fields.dob',
      value: user?.dob,
    },
  ];

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppBar
          title={t('profile.infoTitle', { defaultValue: 'Personal information' })}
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
      >
        {/* ═══════════════════════════════════════════════════════ */}
        {/* ── Avatar hero ──────────────────────────────────────── */}
        {/* ═══════════════════════════════════════════════════════ */}
        <Card>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              navigation.navigate('EditProfile', {
                itemID: 'avatar',
                title: t('profile.avatar.title', { defaultValue: 'Profile photo' }),
              })
            }
            style={{ alignItems: 'center', paddingVertical: spacing.md }}
          >
            <View style={{ position: 'relative' }}>
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={{
                    width: 104,
                    height: 104,
                    borderRadius: 52,
                    backgroundColor: colors.surfaceMuted,
                  }}
                />
              ) : (
                <Avatar name={fullName} size={104} />
              )}

              {/* Camera badge */}
              <View
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 3,
                  borderColor: colors.surface,
                }}
              >
                <Feather name="camera" size={14} color="#FFFFFF" />
              </View>
            </View>

            <Text
              variant="h3"
              style={{ marginTop: spacing.md, fontSize: 17 }}
              numberOfLines={1}
            >
              {fullName}
            </Text>

            <Text
              variant="caption"
              color="textMuted"
              style={{ marginTop: 2 }}
              numberOfLines={1}
            >
              {user?.email}
            </Text>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                marginTop: spacing.sm,
              }}
            >
              <Feather name="edit-2" size={11} color={colors.primary} />
              <Text
                variant="caption"
                color="primary"
                style={{ fontWeight: '600', fontSize: 12 }}
              >
                {t('profile.avatar.change', { defaultValue: 'Change photo' })}
              </Text>
            </View>
          </TouchableOpacity>
        </Card>

        {/* ═══════════════════════════════════════════════════════ */}
        {/* ── Field rows ───────────────────────────────────────── */}
        {/* ═══════════════════════════════════════════════════════ */}
        <Card>
          {rows.map((row, i) => (
            <View key={row.key}>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('EditProfile', {
                    itemID: row.key,
                    title: t(row.labelKey),
                  })
                }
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
                    backgroundColor: colors.surfaceMuted,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Feather name={row.icon} size={16} color={colors.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="caption" color="textMuted">
                    {t(row.labelKey)}
                  </Text>
                  <Text variant="body" numberOfLines={2} style={{ marginTop: 1 }}>
                    {row.value || '—'}
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.textMuted} />
              </TouchableOpacity>
              {i < rows.length - 1 && <Divider />}
            </View>
          ))}
        </Card>

        <Text
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.sm, lineHeight: 18 }}
        >
          {t('profile.infoFootnote', {
            defaultValue:
              'Name, gender and date of birth cannot be changed directly. Contact support if they need to be updated.',
          })}
        </Text>
      </ScrollView>
    </Screen>
  );
}