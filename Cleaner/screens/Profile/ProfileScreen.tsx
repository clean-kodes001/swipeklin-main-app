// Cleaner/screens/Profile/ProfileScreen.tsx
import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Linking,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  AntDesign,
  MaterialCommunityIcons,
  Ionicons,
  FontAwesome,
  Feather,
} from '@expo/vector-icons';
import ImageView from 'react-native-image-viewing';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Screen, Text, Button, Modal, ThemeToggle } from '../../ui';
import { useTheme } from '@theme';
import { logOut } from '../../store/reducer/userSlice';
import { uploadUserProfile } from '../../store/actions/profile/uploadUserProfile';
import { getProfile } from '../../store/actions/profile/getProfile';
import { changeLanguage } from '../../i18n/i18n';
import { Client } from '../../config/client';
import { LOGOUT, ONLINE } from '../../config/apis';

const LANGUAGES = [
  { id: 'en', name: 'English', flag: '🇨🇦' },
  { id: 'fr', name: 'Français', flag: '🇫🇷' },
];

// ── Theme palette ──────────────────────────────────────────────────────
const usePalette = () => {
  const { theme } = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    surface: c.surface ?? (isDark ? '#15172A' : '#FFFFFF'),
    surfaceMuted: c.surfaceMuted ?? (isDark ? '#1E2136' : '#F5F6F8'),
    surfaceTint: c.primarySoft ?? (isDark ? '#1F2E44' : '#E7F0FB'),
    border: c.border ?? c.divider ?? (isDark ? '#2A2E45' : '#E4E4EA'),
    divider: c.divider ?? (isDark ? '#232739' : '#ECECF1'),
    textPrimary: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    textSecondary: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    textMuted: c.textMuted ?? (isDark ? '#7E8299' : '#8A94A2'),
    textInverse: c.textInverse ?? '#FFFFFF',
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    danger: c.danger ?? '#D6293E',
    dangerSoft: c.dangerSoft ?? (isDark ? '#3D1620' : '#FCE8EA'),
    star: '#F5B83D',
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// Reusable settings row
// ─────────────────────────────────────────────────────────────────────────────

interface RowProps {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  palette: ReturnType<typeof usePalette>;
  danger?: boolean;
  isLast?: boolean;
  showChevron?: boolean;
  disabled?: boolean;
}

const Row: React.FC<RowProps> = ({
  icon,
  iconBg,
  title,
  subtitle,
  right,
  onPress,
  palette,
  danger,
  isLast,
  showChevron = true,
  disabled,
}) => {
  const content = (
    <View
      style={{
        minHeight: 68,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 11,
        gap: 13,
      }}>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: iconBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {icon}
      </View>

      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text
          variant="body"
          weight="medium"
          style={{
            fontSize: 13.5,
            color: danger ? palette.danger : palette.textPrimary,
          }}>
          {title}
        </Text>

        {subtitle ? (
          <Text
            variant="caption"
            numberOfLines={1}
            style={{ fontSize: 11.5, color: palette.textMuted }}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {right || null}

      {showChevron && !right ? (
        <Feather name="chevron-right" size={17} color={palette.textMuted} />
      ) : null}
    </View>
  );

  return (
    <>
      {onPress ? (
        <Pressable
          disabled={disabled}
          onPress={onPress}
          android_ripple={{ color: palette.surfaceMuted }}
          style={({ pressed }) => ({
            backgroundColor: pressed ? palette.surfaceMuted : 'transparent',
            opacity: disabled ? 0.5 : 1,
          })}>
          {content}
        </Pressable>
      ) : (
        content
      )}

      {!isLast ? (
        <View
          style={{
            height: 1,
            backgroundColor: palette.divider,
            marginLeft: 66,
            opacity: 0.65,
          }}
        />
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Section
// ─────────────────────────────────────────────────────────────────────────────

const Section: React.FC<{
  title: string;
  palette: ReturnType<typeof usePalette>;
  children: React.ReactNode;
}> = ({ title, palette, children }) => (
  <View style={{ marginBottom: 23 }}>
    <Text
      variant="caption"
      style={{
        textTransform: 'uppercase',
        letterSpacing: 0.9,
        fontSize: 10.5,
        fontWeight: '700',
        color: palette.textMuted,
        marginLeft: 3,
        marginBottom: 9,
      }}>
      {title}
    </Text>

    <View
      style={{
        backgroundColor: palette.surface,
        borderRadius: 17,
        overflow: 'hidden',
      }}>
      {children}
    </View>
  </View>
);

// ─────────────────────────────────────────────────────────────────────────────
// Screen
// ─────────────────────────────────────────────────────────────────────────────

const ProfileScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const palette = usePalette();

  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();

  const { user } = useSelector((s: any) => s.user);

  const [logOutPending, setLogOutPending] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [showLanguageSheet, setShowLanguageSheet] = useState(false);

  // Intro animation
  const heroFade = useRef(new Animated.Value(0)).current;
  const heroSlide = useRef(new Animated.Value(14)).current;
  const sectionsFade = useRef(new Animated.Value(0)).current;
  const sectionsSlide = useRef(new Animated.Value(18)).current;

  useFocusEffect(
    useCallback(() => {
      heroFade.setValue(0);
      heroSlide.setValue(14);
      sectionsFade.setValue(0);
      sectionsSlide.setValue(18);

      Animated.sequence([
        Animated.parallel([
          Animated.timing(heroFade, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(heroSlide, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(sectionsFade, {
            toValue: 1,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(sectionsSlide, {
            toValue: 0,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }, [heroFade, heroSlide, sectionsFade, sectionsSlide]),
  );

  const currentLang =
    LANGUAGES.find((l) => l.id === i18n.language) ?? LANGUAGES[0];

  const firstName = user?.first_name || '';
  const lastName = user?.last_name || '';

  const fullName =
    user?.name ||
    `${firstName} ${lastName}`.trim() ||
    t('profile.cleaner', { defaultValue: 'Cleaner' });

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part.charAt(0).toUpperCase())
    .join('');

  const rating = user?.rating ? Number(user.rating).toFixed(1) : '—';

  const openProfileInfo = () => navigation.navigate('profileinfo');

  // ─────────────────────────────────────────────────────────────────────────
  // Logout
  // ─────────────────────────────────────────────────────────────────────────

  const handleLogout = async () => {
    if (logOutPending) return;

    try {
      setLogOutPending(true);

      await Client({
        method: 'POST',
        path: ONLINE,
        data: { online: 0 },
      });

      await Client({
        method: 'GET',
        path: LOGOUT,
      });

      await AsyncStorage.removeItem('accessToken');
      dispatch(logOut());
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('profile.logout_failed', {
          defaultValue: 'Unable to log out right now. Please try again.',
        }),
      );
    } finally {
      setLogOutPending(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert(
      t('common.logout', { defaultValue: 'Log out' }),
      t('profile.logout_confirm', {
        defaultValue: 'Are you sure you want to log out?',
      }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('common.logout', { defaultValue: 'Log out' }),
          style: 'destructive',
          onPress: handleLogout,
        },
      ],
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Profile photo upload
  // ─────────────────────────────────────────────────────────────────────────

  const processAndUploadImage = async (
    asset: ImagePicker.ImagePickerAsset,
  ) => {
    if (!asset?.uri) return;

    const uri = asset.uri;
    const filename = uri.split('/').pop() || `avatar_${Date.now()}.jpg`;
    const match = /\.([^.]+)$/.exec(filename);
    const ext = match?.[1] || 'jpg';
    const type = asset.mimeType || `image/${ext}`;

    const formData = new FormData();

    formData.append('avatar', { uri, name: `image.${ext}`, type } as any);

    formData.append('first_name', user?.first_name || '');
    formData.append('last_name', user?.last_name || '');
    formData.append('phone', user?.phone ?? '');
    formData.append('dob', user?.dob ?? '');
    formData.append('email', user?.email ?? '');

    formData.append(
      'postal_code',
      user?.postal_code ? user.postal_code.replace(/\s+/g, '') : '',
    );

    formData.append('gender_id', String(user?.gender_id || 0));
    formData.append('address', user?.address ?? '');
    formData.append('distance', user?.distance ? String(user.distance) : '');
    formData.append('country_id', String(user?.country_id ?? ''));
    formData.append('state_id', String(user?.state_id ?? ''));
    formData.append('city_id', String(user?.city_id ?? ''));

    try {
      await dispatch(uploadUserProfile({ data: formData })).unwrap();
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('profile.photo_update_failed', {
          defaultValue:
            'Unable to update your profile photo. Please try again.',
        }),
      );
    }
  };

  const handleLaunchGallery = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          t('common.gallery_permission_required_title', {
            defaultValue: 'Permission required',
          }),
          t('common.gallery_permission_required_message', {
            defaultValue:
              'Please allow access to your photos to choose a picture.',
          }),
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
        allowsMultipleSelection: false,
        selectionLimit: 1,
        presentationStyle: 'fullScreen',
      });

      if (result.canceled || !result.assets?.[0]) return;

      await processAndUploadImage(result.assets[0]);
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('profile.photo_library_failed', {
          defaultValue: 'Unable to access your photo library.',
        }),
      );
    }
  };

  const handleUploadImage = async (type: 'camera' | 'library') => {
    if (type === 'library') {
      await handleLaunchGallery();
      return;
    }

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          t('common.camera_permission_required_title', {
            defaultValue: 'Camera permission required',
          }),
          t('common.camera_permission_required_message', {
            defaultValue:
              'Please allow camera access to take a photo, or choose one from your gallery.',
          }),
          [
            {
              text: t('common.cancel', { defaultValue: 'Cancel' }),
              style: 'cancel',
            },
            {
              text: t('common.choose_from_gallery', {
                defaultValue: 'Choose from Gallery',
              }),
              onPress: handleLaunchGallery,
            },
          ],
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
        cameraType: ImagePicker.CameraType.front,
        presentationStyle: 'fullScreen',
      });

      if (result.canceled || !result.assets?.[0]) return;

      await processAndUploadImage(result.assets[0]);
    } catch (error: any) {
      const cameraUnavailable =
        error?.message?.includes('not available') ||
        error?.message?.includes('Simulator') ||
        error?.message?.includes('Camera');

      Alert.alert(
        cameraUnavailable
          ? t('common.camera_unavailable_title', {
              defaultValue: 'Camera not available',
            })
          : t('common.camera_error_title', {
              defaultValue: 'Camera error',
            }),
        t('common.camera_unavailable_choose_gallery', {
          defaultValue:
            'The camera is not available on this device. Choose a photo from your gallery instead.',
        }),
        [
          { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
          {
            text: t('common.choose_from_gallery', {
              defaultValue: 'Choose from Gallery',
            }),
            onPress: handleLaunchGallery,
          },
        ],
      );
    }
  };

  // Refresh profile whenever the screen is focused
  useFocusEffect(
    useCallback(() => {
      dispatch(getProfile());
    }, [dispatch]),
  );

  const countryFlag =
    user?.site_country_id === 1 ? (
      <Image
        source={require('../../../assets/media/images/canada.png')}
        style={{ width: 25, height: 17, borderRadius: 3 }}
        contentFit="contain"
      />
    ) : user?.site_country_id === 2 ? (
      <Image
        source={require('../../../assets/media/images/naija.png')}
        style={{ width: 25, height: 17, borderRadius: 3 }}
        contentFit="contain"
      />
    ) : null;

  return (
    <Screen edges={['top']}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 35 }}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 8,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <View>
            <Text
              variant="h3"
              weight="semibold"
              style={{ fontSize: 21, color: palette.textPrimary }}>
              {t('profile.profile', { defaultValue: 'Profile' })}
            </Text>

            <Text
              variant="caption"
              style={{
                marginTop: 3,
                fontSize: 11.5,
                color: palette.textMuted,
              }}>
              {t('profile.manage_account', {
                defaultValue: 'Manage your account and preferences',
              })}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('logs')}
            style={{
              width: 40,
              height: 40,
              borderRadius: 14,
              backgroundColor: palette.surfaceMuted,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Feather name="settings" size={17} color={palette.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Profile hero */}
        <Animated.View
          style={{
            marginHorizontal: 18,
            marginTop: 15,
            marginBottom: 27,
            opacity: heroFade,
            transform: [{ translateY: heroSlide }],
          }}>
          <View
            style={{
              padding: 17,
              borderRadius: 20,
              backgroundColor: palette.surface,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
            }}>
            {/* Avatar */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (user?.avatar) {
                  setShowImageViewer(true);
                } else {
                  setShowModal(true);
                }
              }}
              style={{ position: 'relative' }}>
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  overflow: 'hidden',
                  backgroundColor: palette.surfaceTint,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {user?.avatar ? (
                  <Image
                    source={{ uri: user.avatar }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    transition={200}
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <Text
                    weight="semibold"
                    style={{ fontSize: 25, color: palette.primary }}>
                    {initials || 'S'}
                  </Text>
                )}
              </View>

              <View
                style={{
                  position: 'absolute',
                  right: -2,
                  bottom: -1,
                  width: 25,
                  height: 25,
                  borderRadius: 9,
                  backgroundColor: palette.primary,
                  borderWidth: 2.5,
                  borderColor: palette.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Feather name="camera" size={11} color={palette.textInverse} />
              </View>
            </TouchableOpacity>

            {/* Name and details */}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                variant="body"
                weight="semibold"
                numberOfLines={1}
                style={{ fontSize: 16, color: palette.textPrimary }}>
                {fullName}
              </Text>

              <Text
                variant="caption"
                numberOfLines={1}
                style={{
                  marginTop: 4,
                  fontSize: 11.5,
                  color: palette.textMuted,
                }}>
                {user?.email ||
                  t('profile.add_email_prompt', {
                    defaultValue: 'Add your email address',
                  })}
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 9,
                }}>
                <FontAwesome name="star" size={11} color={palette.star} />

                <Text
                  variant="caption"
                  weight="semibold"
                  style={{ color: palette.textPrimary }}>
                  {rating}
                </Text>

                <View
                  style={{
                    width: 1,
                    height: 12,
                    backgroundColor: palette.divider,
                    marginHorizontal: 3,
                  }}
                />

                <Text variant="caption" style={{ color: palette.textMuted }}>
                  {t('profile.cleaner', { defaultValue: 'Cleaner' })}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={openProfileInfo}
              style={{
                width: 35,
                height: 35,
                borderRadius: 12,
                backgroundColor: palette.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Feather name="edit-2" size={14} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Settings sections */}
        <Animated.View
          style={{
            paddingHorizontal: 18,
            opacity: sectionsFade,
            transform: [{ translateY: sectionsSlide }],
          }}>
          {/* Account */}
          <Section
            title={t('profile.section_account', { defaultValue: 'Account' })}
            palette={palette}>
            <Row
              icon={
                <Ionicons
                  name="person-outline"
                  size={17}
                  color={palette.primary}
                />
              }
              iconBg={palette.surfaceTint}
              title={t('profile.personal_information', {
                defaultValue: 'Personal information',
              })}
              subtitle={t('profile.personal_information_sub', {
                defaultValue: 'Name, email, phone and address',
              })}
              onPress={openProfileInfo}
              palette={palette}
            />

            <Row
              icon={
                <Ionicons
                  name="document-text-outline"
                  size={17}
                  color={palette.primary}
                />
              }
              iconBg={palette.surfaceTint}
              title={t('profile.upload_documents', {
                defaultValue: 'Upload documents',
              })}
              subtitle={t('profile.upload_documents_sub', {
                defaultValue: 'Identity and verification documents',
              })}
              onPress={() => navigation.navigate('documentupload')}
              palette={palette}
            />

            <Row
              icon={
                <AntDesign
                  name="credit-card"
                  size={17}
                  color={palette.primary}
                />
              }
              iconBg={palette.surfaceTint}
              title={t('profile.my_account', { defaultValue: 'My Account' })}
              subtitle={t('profile.my_account_sub', {
                defaultValue: 'Manage your payout bank account',
              })}
              onPress={() => navigation.navigate('myaccount')}
              palette={palette}
              isLast
            />
          </Section>

          {/* Preferences */}
          <Section
            title={t('profile.section_preferences', {
              defaultValue: 'Preferences',
            })}
            palette={palette}>
            <Row
              icon={
                <MaterialCommunityIcons
                  name="earth"
                  size={18}
                  color={palette.primary}
                />
              }
              iconBg={palette.surfaceTint}
              title={t('profile.country', { defaultValue: 'Country' })}
              subtitle={t('profile.country_sub', {
                defaultValue: 'Your selected service country',
              })}
              right={countryFlag}
              palette={palette}
              showChevron={false}
            />

            <Row
              icon={
                <MaterialCommunityIcons
                  name="translate"
                  size={18}
                  color={palette.primary}
                />
              }
              iconBg={palette.surfaceTint}
              title={t('profile.language', { defaultValue: 'Language' })}
              subtitle={t('profile.language_sub', {
                defaultValue: 'Choose your preferred language',
              })}
              right={
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 7,
                  }}>
                  <Text
                    variant="caption"
                    style={{ color: palette.textSecondary }}>
                    {currentLang.flag} {currentLang.name}
                  </Text>

                  <Feather
                    name="chevron-right"
                    size={17}
                    color={palette.textMuted}
                  />
                </View>
              }
              onPress={() => setShowLanguageSheet(true)}
              palette={palette}
            />

            <View
              style={{
                minHeight: 68,
                paddingHorizontal: 15,
                paddingVertical: 11,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 13,
              }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: palette.surfaceTint,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Ionicons
                  name="moon-outline"
                  size={17}
                  color={palette.primary}
                />
              </View>

              <View style={{ flex: 1 }}>
                <ThemeToggle
                  label={t('profile.appearance', {
                    defaultValue: 'Appearance',
                  })}
                />
              </View>
            </View>
          </Section>

          {/* Support */}
          <Section
            title={t('profile.section_support', { defaultValue: 'Support' })}
            palette={palette}>
            <Row
              icon={<AntDesign name="mail" size={17} color={palette.primary} />}
              iconBg={palette.surfaceTint}
              title={t('profile.contact_us', { defaultValue: 'Contact Us' })}
              subtitle={t('profile.contact_us_sub', {
                defaultValue: 'Talk to our support team',
              })}
              onPress={() => navigation.navigate('contactus')}
              palette={palette}
            />

            <Row
              icon={<AntDesign name="team" size={17} color={palette.primary} />}
              iconBg={palette.surfaceTint}
              title={t('profile.invite_friends', {
                defaultValue: 'Invite Friends',
              })}
              subtitle={t('profile.invite_friends_sub', {
                defaultValue: 'Invite others and earn referral bonuses',
              })}
              onPress={() => navigation.navigate('invitefriends')}
              palette={palette}
              isLast
            />
          </Section>

          {/* Account actions */}
          <Section
            title={t('profile.section_account_actions', {
              defaultValue: 'Account actions',
            })}
            palette={palette}>
            <Row
              icon={<Feather name="log-out" size={17} color={palette.danger} />}
              iconBg={palette.dangerSoft}
              title={t('common.logout', { defaultValue: 'Log out' })}
              subtitle={
                logOutPending
                  ? t('profile.signing_out', { defaultValue: 'Signing out...' })
                  : t('profile.logout_sub', {
                      defaultValue: 'Sign out of your account',
                    })
              }
              onPress={confirmLogout}
              palette={palette}
              danger
              disabled={logOutPending}
              showChevron={false}
              right={
                logOutPending ? (
                  <MaterialCommunityIcons
                    name="loading"
                    size={18}
                    color={palette.danger}
                  />
                ) : null
              }
            />

            <Row
              icon={<AntDesign name="delete" size={17} color={palette.danger} />}
              iconBg={palette.dangerSoft}
              title={t('profile.delete_account', {
                defaultValue: 'Delete Account',
              })}
              subtitle={t('profile.delete_account_sub', {
                defaultValue: 'Permanently remove your account',
              })}
              onPress={() => {
                Alert.alert(
                  t('profile.delete_account_title', {
                    defaultValue: 'Delete Account',
                  }),
                  t('profile.delete_account_confirm', {
                    defaultValue:
                      'This will permanently remove your account. Continue?',
                  }),
                  [
                    {
                      text: t('common.cancel', { defaultValue: 'Cancel' }),
                      style: 'cancel',
                    },
                    {
                      text: t('profile.delete_account_proceed', {
                        defaultValue: 'Continue',
                      }),
                      style: 'destructive',
                      onPress: () =>
                        Linking.openURL('https://swipeklin.com/data-safety'),
                    },
                  ],
                );
              }}
              palette={palette}
              danger
              showChevron={false}
              isLast
            />
          </Section>

          {/* App version */}
          <View
            style={{
              alignItems: 'center',
              paddingTop: 3,
              paddingBottom: 16,
            }}>
            <Text
              variant="caption"
              style={{
                fontSize: 10.5,
                letterSpacing: 0.3,
                color: palette.textMuted,
              }}>
              {t('profile.app_version', {
                version: '1.0',
                defaultValue: 'SwipeKlin Cleaner · v{{version}}',
              })}
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Full-screen profile photo */}
      <ImageView
        images={user?.avatar ? [{ uri: user.avatar }] : []}
        imageIndex={0}
        visible={showImageViewer && !!user?.avatar}
        onRequestClose={() => setShowImageViewer(false)}
        FooterComponent={() => (
          <View
            style={{
              paddingBottom: 48,
              paddingHorizontal: 24,
              alignItems: 'center',
            }}>
            <Button
              label={t('profile.change_picture', {
                defaultValue: 'Change Picture',
              })}
              onPress={() => {
                setShowImageViewer(false);
                setShowModal(true);
              }}
              size="md"
            />
          </View>
        )}
      />

      {/* Change profile photo */}
      <Modal
        visible={showModal}
        onClose={() => setShowModal(false)}
        variant="center">
        <View style={{ paddingTop: 4 }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 15,
              backgroundColor: palette.surfaceTint,
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
              marginBottom: 13,
            }}>
            <Feather name="camera" size={20} color={palette.primary} />
          </View>

          <Text
            variant="h3"
            weight="semibold"
            align="center"
            style={{ marginBottom: 5, color: palette.textPrimary }}>
            {t('profile.update_photo_title', {
              defaultValue: 'Update profile photo',
            })}
          </Text>

          <Text
            variant="caption"
            align="center"
            style={{ marginBottom: 20, color: palette.textMuted }}>
            {t('profile.update_photo_sub', {
              defaultValue:
                'Choose a photo that helps customers recognise you.',
            })}
          </Text>

          <TouchableOpacity
            onPress={() => {
              setShowModal(false);
              handleUploadImage('camera');
            }}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 13,
              padding: 14,
              borderRadius: 14,
              backgroundColor: palette.surfaceMuted,
              marginBottom: 9,
            }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: palette.surfaceTint,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Feather name="camera" size={17} color={palette.primary} />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                variant="body"
                weight="medium"
                style={{ color: palette.textPrimary }}>
                {t('common.take_selfie', { defaultValue: 'Take a Selfie' })}
              </Text>

              <Text
                variant="caption"
                style={{ marginTop: 3, color: palette.textMuted }}>
                {t('profile.take_new_picture', {
                  defaultValue: 'Take a new picture',
                })}
              </Text>
            </View>

            <Feather
              name="chevron-right"
              size={17}
              color={palette.textMuted}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setShowModal(false);
              handleUploadImage('library');
            }}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 13,
              padding: 14,
              borderRadius: 14,
              backgroundColor: palette.surfaceMuted,
            }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 13,
                backgroundColor: palette.surfaceTint,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Feather name="image" size={17} color={palette.primary} />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                variant="body"
                weight="medium"
                style={{ color: palette.textPrimary }}>
                {t('common.choose_picture', {
                  defaultValue: 'Choose a Picture',
                })}
              </Text>

              <Text
                variant="caption"
                style={{ marginTop: 3, color: palette.textMuted }}>
                {t('profile.select_from_gallery', {
                  defaultValue: 'Select from your gallery',
                })}
              </Text>
            </View>

            <Feather
              name="chevron-right"
              size={17}
              color={palette.textMuted}
            />
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Language selection */}
      <Modal
        visible={showLanguageSheet}
        onClose={() => setShowLanguageSheet(false)}
        variant="sheet">
        <View style={{ paddingTop: 4 }}>
          <Text
            variant="h3"
            weight="semibold"
            style={{ marginBottom: 5, color: palette.textPrimary }}>
            {t('profile.language', { defaultValue: 'Language' })}
          </Text>

          <Text
            variant="caption"
            style={{ marginBottom: 19, color: palette.textMuted }}>
            {t('profile.choose_language', {
              defaultValue: 'Choose the language you want to use.',
            })}
          </Text>

          {LANGUAGES.map((language) => {
            const active = i18n.language === language.id;

            return (
              <TouchableOpacity
                key={language.id}
                onPress={() => {
                  changeLanguage(language.id);
                  setShowLanguageSheet(false);
                }}
                activeOpacity={0.75}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 15,
                  paddingVertical: 15,
                  borderRadius: 14,
                  marginBottom: 9,
                  backgroundColor: active
                    ? palette.surfaceTint
                    : palette.surfaceMuted,
                }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 13,
                  }}>
                  <Text style={{ fontSize: 21 }}>{language.flag}</Text>

                  <Text
                    variant="body"
                    weight="medium"
                    style={{
                      color: active ? palette.primary : palette.textPrimary,
                    }}>
                    {language.name}
                  </Text>
                </View>

                {active ? (
                  <View
                    style={{
                      width: 23,
                      height: 23,
                      borderRadius: 12,
                      backgroundColor: palette.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Feather
                      name="check"
                      size={13}
                      color={palette.textInverse}
                    />
                  </View>
                ) : (
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      borderWidth: 1,
                      borderColor: palette.border,
                    }}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </Modal>
    </Screen>
  );
};

export default ProfileScreen;