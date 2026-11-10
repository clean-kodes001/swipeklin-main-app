// Cleaner/screens/Profile/ProfileInfo.tsx
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  MaterialCommunityIcons,
  Ionicons,
  Feather,
} from '@expo/vector-icons';

import { Screen, Text, Button, Head, Modal } from '../../ui';
import { useTheme } from '@theme';

// ── Theme palette — reads `useTheme()` and always returns usable colors ──
const usePalette = () => {
  const { theme } = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    background: c.background ?? (isDark ? '#0E1020' : '#F5F6F8'),
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceMuted: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    surfaceTint: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    border: c.border ?? c.divider ?? (isDark ? '#2A2E45' : '#E4E4EA'),
    divider: c.divider ?? (isDark ? '#232739' : '#ECECF1'),
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A94A2'),
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
  };
};

type ProfileRowProps = {
  icon: React.ReactNode;
  title: string;
  value?: string | null;
  locked?: boolean;
  onPress?: () => void;
};

const ProfileInfo: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const palette = usePalette();
  const { spacing } = theme;

  const navigation = useNavigation<any>();

  const { unAuthenticated } = useSelector((s: any) => s.data);
  const { user } = useSelector((s: any) => s.user);

  const [lockedField, setLockedField] = useState<string | null>(null);

  const goToEditProfile = (id: string, title: string) => {
    navigation.navigate('editprofileinfo', { itemID: id, title });
  };

  const contactRows: ProfileRowProps[] = [
    {
      icon: (
        <MaterialCommunityIcons
          name="email-outline"
          size={19}
          color={palette.primary}
        />
      ),
      title: t('login.email_label', { defaultValue: 'Email' }),
      value: user?.email,
      onPress: () => goToEditProfile('email', 'Email'),
    },
    {
      icon: (
        <MaterialCommunityIcons
          name="phone-outline"
          size={19}
          color={palette.primary}
        />
      ),
      title: t('profile2.phone_header', { defaultValue: 'Phone' }),
      value: user?.phone,
      onPress: () => goToEditProfile('phone', 'Phone'),
    },
    {
      icon: (
        <MaterialCommunityIcons
          name="home-outline"
          size={19}
          color={palette.primary}
        />
      ),
      title: t('profile.label_address', { defaultValue: 'Address' }),
      value: user?.address,
      onPress: () => goToEditProfile('address', 'Address'),
    },
    {
      icon: (
        <MaterialCommunityIcons
          name="map-marker-distance"
          size={19}
          color={palette.primary}
        />
      ),
      title: t('profile2.distance_in_km', { defaultValue: 'Distance (km)' }),
      value:
        user?.distance !== null && user?.distance !== undefined
          ? `${user.distance} km`
          : undefined,
      onPress: () => goToEditProfile('distance', 'Distance'),
    },
  ];

  const personalRows: ProfileRowProps[] = [
    {
      icon: (
        <Ionicons name="person-outline" size={19} color={palette.textMuted} />
      ),
      title: t('contactSupport.name_label', { defaultValue: 'Name' }),
      value: user?.name,
      locked: true,
      onPress: () => setLockedField('Name'),
    },
    {
      icon: (
        <MaterialCommunityIcons
          name="human-male-female"
          size={19}
          color={palette.textMuted}
        />
      ),
      title: t('contactSupport.label_gender', { defaultValue: 'Gender' }),
      value: unAuthenticated?.gender?.find(
        (g: any) => Number(g.id) === Number(user?.gender_id),
      )?.name,
      locked: true,
      onPress: () => setLockedField('Gender'),
    },
    {
      icon: (
        <MaterialCommunityIcons
          name="calendar-blank-outline"
          size={19}
          color={palette.textMuted}
        />
      ),
      title: t('contactSupport.dob_label', { defaultValue: 'Date of Birth' }),
      value: user?.dob,
      locked: true,
      onPress: () => setLockedField('DOB'),
    },
  ];

  const ProfileRow = ({
    icon,
    title,
    value,
    locked,
    onPress,
  }: ProfileRowProps) => (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: palette.surfaceMuted }}
      style={({ pressed }) => ({
        minHeight: 76,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 12,
        gap: 13,
        backgroundColor: pressed ? palette.surfaceMuted : 'transparent',
      })}>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 11,
          backgroundColor: locked ? palette.surfaceMuted : palette.surfaceTint,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {icon}
      </View>

      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <Text
          variant="caption"
          style={{
            fontSize: 11.5,
            fontWeight: '400',
            color: palette.textMuted,
          }}>
          {title}
        </Text>

        <Text
          variant="body"
          numberOfLines={2}
          style={{
            fontSize: 13.5,
            fontWeight: '400',
            lineHeight: 19,
            color: palette.textPrimary,
          }}>
          {value ||
            t('profile2.not_provided', { defaultValue: 'Not provided' })}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        {locked ? (
          <MaterialCommunityIcons
            name="lock-outline"
            size={15}
            color={palette.textMuted}
          />
        ) : (
          <Feather name="chevron-right" size={17} color={palette.textMuted} />
        )}
      </View>
    </Pressable>
  );

  const ProfileSection = ({
    title,
    subtitle,
    rows,
  }: {
    title: string;
    subtitle: string;
    rows: ProfileRowProps[];
  }) => (
    <View style={{ marginTop: 27 }}>
      <View style={{ marginBottom: 11, paddingHorizontal: 2 }}>
        <Text
          variant="body"
          style={{
            fontSize: 15,
            fontWeight: '500',
            color: palette.textPrimary,
          }}>
          {title}
        </Text>

        <Text
          variant="caption"
          style={{
            fontSize: 11.5,
            fontWeight: '400',
            marginTop: 4,
            color: palette.textMuted,
          }}>
          {subtitle}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 16,
          overflow: 'hidden',
        }}>
        {rows.map((item, index) => (
          <View key={item.title}>
            <ProfileRow {...item} />
            {index !== rows.length - 1 && (
              <View
                style={{
                  height: 1,
                  backgroundColor: palette.divider,
                  marginLeft: 64,
                  opacity: 0.65,
                }}
              />
            )}
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <Screen edges={['top', 'bottom']}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: spacing.xl,
          backgroundColor: palette.background,
        }}>
        <Head
          pageTitle={t('profile.profile_information', {
            defaultValue: 'Profile Information',
          })}
          type={2}
          navigation={navigation}
        />
      </View>

      <Screen padded scroll keyboardAvoiding background="background">
        <View style={{ paddingTop: spacing.md }}>
          <Text
            variant="h2"
            style={{
              fontSize: 23,
              fontWeight: '400',
              letterSpacing: -0.5,
              color: palette.textPrimary,
            }}>
            {t('profile2.your_information', {
              defaultValue: 'Your information',
            })}
          </Text>

          <Text
            variant="body"
            style={{
              marginTop: 7,
              fontSize: 13,
              fontWeight: '400',
              lineHeight: 21,
              maxWidth: 310,
              color: palette.textSecondary,
            }}>
            {t('profile2.subtitle', {
              defaultValue:
                'View and manage the details associated with your SwipeKlin account.',
            })}
          </Text>
        </View>

        <ProfileSection
          title={t('profile2.contact_header', {
            defaultValue: 'Contact details',
          })}
          subtitle={t('profile2.contact_subtitle', {
            defaultValue: 'Details you can update anytime',
          })}
          rows={contactRows}
        />

        <ProfileSection
          title={t('profile2.personal_header', {
            defaultValue: 'Personal details',
          })}
          subtitle={t('profile2.personal_subtitle', {
            defaultValue:
              'These details are protected and require identity verification to change',
          })}
          rows={personalRows}
        />

       {/* Privacy note */}
<View
  style={{
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 15,
    marginTop: 25,
    marginBottom: 25,
    borderRadius: 15,
    backgroundColor: palette.isDark
      ? palette.surfaceMuted        // #1E2136 — real panel, not the tint
      : palette.surfaceTint,        // #E7F0FB — light blue card
    borderWidth: 1,
    borderColor: palette.isDark
      ? palette.border              // #2A2E45 — visible edge on dark
      : 'transparent',
  }}>
  <MaterialCommunityIcons
    name="shield-check-outline"
    size={19}
    color={palette.primary}
  />

  <View style={{ flex: 1, gap: 5 }}>
    <Text
      variant="body"
      style={{
        fontSize: 13,
        fontWeight: '500',
        color: palette.textPrimary,
      }}>
      {t('profile2.protected_title', {
        defaultValue: 'Your information is protected',
      })}
    </Text>

    <Text
      variant="caption"
      style={{
        fontSize: 11.5,
        fontWeight: '400',
        lineHeight: 19,
        color: palette.textSecondary,
      }}>
      {t('profile2.protected_body', {
        defaultValue:
          'Your personal details help us keep your account secure and provide a reliable cleaning experience.',
      })}
    </Text>
  </View>
</View>

      </Screen>

      {/* Locked information */}
      <Modal
        visible={!!lockedField}
        onClose={() => setLockedField(null)}
        variant="sheet">
        <View
          style={{
            alignItems: 'center',
            paddingTop: spacing.sm,
            paddingBottom: spacing.md,
          }}>
          <View
            style={{
              width: 50,
              height: 50,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: palette.surfaceTint,
              marginBottom: spacing.md,
            }}>
            <MaterialCommunityIcons
              name="shield-lock-outline"
              size={24}
              color={palette.primary}
            />
          </View>

          <Text
            variant="h3"
            style={{
              fontSize: 18,
              fontWeight: '400',
              textAlign: 'center',
              color: palette.textPrimary,
            }}>
            {t('profile2.locked_title', {
              field: lockedField ?? '',
              defaultValue: "{{field}} can't be changed",
            })}
          </Text>

          <Text
            variant="bodySmall"
            style={{
              textAlign: 'center',
              lineHeight: 21,
              fontWeight: '400',
              marginTop: spacing.sm,
              maxWidth: 290,
              color: palette.textSecondary,
            }}>
            {t('profile2.verify_identity_note', {
              defaultValue:
                'For your security, this detail requires identity verification. Please contact support to make changes.',
            })}
          </Text>
        </View>

        <Button
          label={t('contactSupport.title', { defaultValue: 'Contact Support' })}
          onPress={() => {
            setLockedField(null);
            navigation.navigate('contactsupport');
          }}
          size="md"
          fullWidth
          style={{ marginTop: spacing.sm, backgroundColor: palette.primary }}
        />

        <Pressable
          onPress={() => setLockedField(null)}
          style={{ alignItems: 'center', paddingVertical: spacing.md }}>
          <Text
            variant="body"
            style={{
              fontSize: 13,
              fontWeight: '400',
              color: palette.textSecondary,
            }}>
            {t('common.cancel', { defaultValue: 'Cancel' })}
          </Text>
        </Pressable>
      </Modal>
    </Screen>
  );
};

export default ProfileInfo; 