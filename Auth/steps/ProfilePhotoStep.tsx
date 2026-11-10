// src/components/Auth/steps/ProfilePhotoStep.tsx
import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image as RNImage,
  Alert,
  Modal,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthStackParamList } from '../AuthNavigator';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../Customer/src/i18n';
import { Button, Screen, Text } from '@ui';
import { HeaderWithStep } from './_shared';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ProfilePhoto'>;
type Route = RouteProp<AuthStackParamList, 'ProfilePhoto'>;

const ProfilePhotoStep: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);

  const handleImageResult = (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
    setIsSheetVisible(false);
  };

  const takeSelfie = async () => {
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
    handleImageResult(result);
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
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    handleImageResult(result);
  };

  const next = () => {
    navigation.navigate('ProfileDetails', {
      signupData: {
        ...route.params.signupData,
        ...(photoUri ? { photoUri } : {}),
      },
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
          onPress={() => setIsSheetVisible(true)}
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
            onPress={() => setIsSheetVisible(true)}
            variant="primary"
            size="lg"
          />

          {photoUri && (
            <Button
              label={t('auth.profile_photo.continue', {
                defaultValue: 'Continue',
              })}
              onPress={next}
              variant="ghost"
              size="lg"
              style={{ marginTop: spacing.sm }}
            />
          )}

          {!photoUri && (
            <Button
              label={t('auth.profile_photo.skip', {
                defaultValue: 'Skip for now',
              })}
              onPress={next}
              variant="ghost"
              size="lg"
              style={{ marginTop: spacing.sm }}
            />
          )}
        </View>
      </View>

      <Modal
        visible={isSheetVisible}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setIsSheetVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalDismissArea}
            onPress={() => setIsSheetVisible(false)}
          />

          <View
            style={[
              styles.bottomSheet,
              {
                backgroundColor: colors.surface,
                paddingBottom: Math.max(insets.bottom, spacing.xl),
                borderTopLeftRadius: radius.xl ?? 24,
                borderTopRightRadius: radius.xl ?? 24,
              },
            ]}
          >
            <View style={styles.dragHandle} />

            <Text
              variant="h2"
              style={{ marginBottom: spacing.lg, textAlign: 'center' }}
            >
              {t('auth.profile_photo.sheet_title', {
                defaultValue: 'Add a Profile Photo',
              })}
            </Text>

            <TouchableOpacity
              onPress={takeSelfie}
              style={[
                styles.sheetOption,
                {
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: colors.primary + '15' },
                ]}
              >
                <Feather name="camera" size={20} color={colors.primary} />
              </View>
              <Text variant="body" style={{ flex: 1, fontWeight: '500' }}>
                {t('auth.profile_photo.take_selfie', {
                  defaultValue: 'Take a Selfie',
                })}
              </Text>
              <Feather name="chevron-right" size={20} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={chooseFromGallery}
              style={[
                styles.sheetOption,
                {
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: colors.primary + '15' },
                ]}
              >
                <Feather name="image" size={20} color={colors.primary} />
              </View>
              <Text variant="body" style={{ flex: 1, fontWeight: '500' }}>
                {t('auth.profile_photo.choose_from_gallery', {
                  defaultValue: 'Choose from Gallery',
                })}
              </Text>
              <Feather name="chevron-right" size={20} color={colors.textMuted} />
            </TouchableOpacity>

            <Button
              label={t('common.cancel', { defaultValue: 'Cancel' })}
              onPress={() => setIsSheetVisible(false)}
              variant="ghost"
              size="md"
              style={{ marginTop: spacing.sm }}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalDismissArea: { flex: 1 },
  bottomSheet: {
    paddingHorizontal: 24,
    paddingTop: 12,
    width: '100%',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 20,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
});

export default ProfilePhotoStep;