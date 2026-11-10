// Cleaner/components/Auth/steps/ProfilePhotoStep.tsx
import React, { useState } from 'react';
import { Alert, Image as RNImage, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button, Modal } from '../../../ui';
import { useTheme } from '@theme';
import type { AuthStackParamList } from '../../../navigation/types';
import { HeaderWithStep } from './_shared';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ProfilePhoto'>;
type Route = RouteProp<AuthStackParamList, 'ProfilePhoto'>;

const ProfilePhotoStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { colors, spacing, radius } = theme;

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleResult = (result: ImagePicker.ImagePickerResult) => {
    // Guard against an empty `assets` array (can happen on some Android
    // OEMs) and against the user cancelling.
    console.log('handleResult',result)
    if (!result.canceled && result.assets?.[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
    setSheetOpen(false);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('errors.generic', { defaultValue: 'Something went wrong' }),
        t('auth.profile_photo.camera_permission', {
          defaultValue: 'Camera permission is required to take a selfie.',
        }),
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      cameraType: ImagePicker.CameraType.front,
    });
    handleResult(result);
  };

  const chooseFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('errors.generic', { defaultValue: 'Something went wrong' }),
        t('auth.profile_photo.permission_denied', {
          defaultValue:
            'Photo library access is required to choose a photo from your gallery.',
        }),
      );
      return;
    }

    console.log('selecting')
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    console.log('selcteded')
    handleResult(result);
  };

  /**
   * Forward the picker result (or `null` when skipped) plus the signup
   * params we were handed (`email`, `otp`, `marketing`) to the next screen.
   * That screen is responsible for actually persisting the avatar once the
   * rest of the profile is complete.
   */
  const next = () => {
    navigation.navigate('ProfileDetails', {
      email: route.params?.email,
      otp: route.params?.otp,
      marketing: route.params?.marketing,
      photoUri: photoUri ?? undefined,
    });
  };

  return (
    <Screen padded scroll>
      <HeaderWithStep onBack={() => navigation.goBack()} active={3} />

      <Text variant="h1" style={{ marginBottom: spacing.xs }}>
        {t('auth.profile_photo.title', {
          defaultValue: 'Add a profile photo',
        })}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        style={{ marginBottom: spacing.xxl }}
      >
        {t('auth.profile_photo.subtitle', {
          defaultValue:
            'Help cleaners recognize you when they arrive. You can update or change your photo anytime.',
        })}
      </Text>

      <View style={{ alignItems: 'center', marginTop: spacing.xl }}>
        <TouchableOpacity
          onPress={() => setSheetOpen(true)}
          activeOpacity={0.85}
          style={{
            width: 140,
            height: 140,
            borderRadius: 70,
            borderWidth: 2,
            borderColor: colors.border,
            borderStyle: 'dashed',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            backgroundColor: colors.surfaceMuted,
          }}
        >
          {photoUri ? (
            <RNImage
              source={{ uri: photoUri }}
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <Feather name="camera" size={36} color={colors.primary} />
          )}
        </TouchableOpacity>

        <Text
          variant="caption"
          color="textMuted"
          style={{ marginTop: spacing.sm }}
        >
          {photoUri
            ? t('auth.profile_photo.looking_good', {
                defaultValue: 'Looking good!',
              })
            : t('auth.profile_photo.tap_to_add', {
                defaultValue: 'Tap to add a photo',
              })}
        </Text>

        <View style={{ width: '100%', marginTop: spacing.xl }}>
          <Button
            label={
              photoUri
                ? t('auth.profile_photo.change', {
                    defaultValue: 'Change photo',
                  })
                : t('auth.profile_photo.upload', {
                    defaultValue: 'Upload photo',
                  })
            }
            onPress={() => setSheetOpen(true)}
            size="lg"
            fullWidth
          />
          <Button
            label={
              photoUri
                ? t('auth.profile_photo.continue', {
                    defaultValue: 'Continue',
                  })
                : t('auth.profile_photo.skip', { defaultValue: 'Skip for now' })
            }
            onPress={next}
            variant="ghost"
            size="lg"
            fullWidth
            style={{ marginTop: spacing.sm }}
          />
        </View>
      </View>

      <Modal visible={sheetOpen} onClose={() => setSheetOpen(false)} variant="sheet">
        <Text variant="h2" align="center" style={{ marginBottom: spacing.lg }}>
          {t('auth.profile_photo.sheet_title', {
            defaultValue: 'Add a Profile Photo',
          })}
        </Text>

        <TouchableOpacity
          onPress={takePhoto}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: spacing.md,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            marginBottom: spacing.md,
          }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: spacing.md,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Feather name="camera" size={20} color={colors.primary} />
          </View>
          <Text variant="body" weight="medium" style={{ flex: 1 }}>
            {t('auth.profile_photo.take_selfie', {
              defaultValue: 'Take a Selfie',
            })}
          </Text>
          <Feather name="chevron-right" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={chooseFromGallery}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: spacing.md,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            marginBottom: spacing.md,
          }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: spacing.md,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Feather name="image" size={20} color={colors.primary} />
          </View>
          <Text variant="body" weight="medium" style={{ flex: 1 }}>
            {t('auth.profile_photo.choose_from_gallery', {
              defaultValue: 'Choose from Gallery',
            })}
          </Text>
          <Feather name="chevron-right" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <Button
          label={t('common.cancel', { defaultValue: 'Cancel' })}
          onPress={() => setSheetOpen(false)}
          variant="ghost"
          size="md"
          fullWidth
        />
      </Modal>
    </Screen>
  );
};

export default ProfilePhotoStep;