// Cleaner/screens/Profile/Step2.tsx
import React, { useState } from 'react';
import { Alert, Platform, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Screen, Text, Button, Modal } from '../../ui';
import { useTheme } from '@theme';
import StepsTopbar from '../../components/Onboarding/StepsBar';
import { uploadProfile } from '../../store/actions/profile/uploadProfile';
import { getOnboardingStatus } from '../../store/actions/profile/getOnboardingStatus';
import { validateAvatar } from '../../utils/fileValidation';
import { showToast } from '../../utils/showToast';

const Step2: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const { user, onboardingStatus } = useSelector((s: any) => s.user);
  const dispatch = useDispatch<any>();
  const [image, setImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleNext = async () => {
    if (uploading) return;

    const hasNewImage = !!image?.uri;
    const hasExistingPhoto = user?.has_real_avatar ?? !!user?.avatar;
    const onboarding = onboardingStatus?.onboarding_status;
    const requiredBioFields = Array.isArray(onboarding?.required_bio_fields)
      ? onboarding.required_bio_fields
      : [];
    const requiresNewAvatar = requiredBioFields.includes('avatar');
    const needsBioFields = requiredBioFields.some(
      (f: string) => f !== 'avatar',
    );
    const needsDocuments =
      onboarding?.document_upload === 1 || onboarding?.document_upload === true;

    console.log('[Step2] handleNext', {
      hasNewImage,
      hasExistingPhoto,
      requiresNewAvatar,
      needsBioFields,
      needsDocuments,
      imageUri: image?.uri,
      imageMime: image?.mimeType,
    });

    if ((requiresNewAvatar || !hasExistingPhoto) && !hasNewImage) {
      showToast({ type: 0, message: t('onboarding.photo_required') });
      return;
    }

    let avatar: any = null;
    if (hasNewImage) {
      const assetUri = image!.uri;
      const uri =
        Platform.OS === 'android' ? assetUri : assetUri.replace('file://', '');
      const filename = assetUri.split('/').pop() ?? `avatar_${Date.now()}.jpg`;
      const match = /\.(\w+)$/.exec(filename);
      const ext = match?.[1] || 'jpg';
      const imageType =
        image!.mimeType || (match ? `image/${match[1]}` : 'image/jpeg');
      avatar = { uri, name: `image.${ext}`, type: imageType };
      console.log('[Step2] prepared avatar', avatar);
    }

    // No new image → nothing to upload, just advance.
    if (!avatar) {
      console.log('[Step2] no new avatar — navigating to step3');
      navigation.navigate('step3');
      return;
    }

    const formData = new FormData();
    formData.append('avatar', avatar as any);

    setUploading(true);
    try {
      console.log('[Step2] dispatching uploadProfile');
      const uploadResult = await dispatch(
        uploadProfile({
          navigation,
          data: formData,
          isUpdate: true,
          nextStage: null,
          nextPage: null,
        }),
      ).unwrap();
      console.log('[Step2] uploadProfile OK', uploadResult);

      // Refresh status separately — a failure here should NOT block the user.
      try {
        await dispatch(getOnboardingStatus()).unwrap();
        console.log('[Step2] getOnboardingStatus OK');
      } catch (statusErr) {
        console.warn('[Step2] getOnboardingStatus failed', statusErr);
      }

      if (requiresNewAvatar && !needsBioFields) {
        const target = needsDocuments ? 'step4' : 'successInfo';
        console.log('[Step2] navigating →', target);
        navigation.navigate(target);
      } else {
        console.log('[Step2] navigating → step3');
        navigation.navigate('step3');
      }
    } catch (err: any) {
      console.warn('[Step2] uploadProfile FAILED', err);
      const message =
        err?.message ??
        err?.payload?.message ??
        t('onboarding.photo_update_failed', {
          defaultValue: 'Could not update your photo. Please try again.',
        });
      showToast({ type: 0, message });
      // Also alert — toast may not render inside MainStack.
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        message,
      );
    } finally {
      setUploading(false);
    }
  };

  const handlePressed = async (type: 'camera' | 'library') => {
    try {
      const permission =
        type === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        if (type === 'camera') {
          Alert.alert(
            t('common.camera_permission_required_title'),
            t('common.camera_permission_required_message'),
            [
              { text: t('common.cancel'), style: 'cancel' },
              {
                text: t('common.choose_from_gallery'),
                onPress: () => handlePressed('library'),
              },
            ],
          );
        } else {
          showToast({
            type: 0,
            message: t('common.gallery_permission_required_message', {
              defaultValue: 'Please allow photo library access to continue.',
            }),
          });
        }
        return;
      }

      const baseOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsMultipleSelection: false,
        selectionLimit: 1,
        presentationStyle: 'fullScreen' as const,
      };

      const result =
        type === 'camera'
          ? await ImagePicker.launchCameraAsync({
              ...baseOptions,
              cameraType: ImagePicker.CameraType.front,
            })
          : await ImagePicker.launchImageLibraryAsync(baseOptions);

      console.log('[Step2] picker result', {
        canceled: result.canceled,
        assetCount: result.assets?.length ?? 0,
        uri: result.assets?.[0]?.uri,
        mimeType: result.assets?.[0]?.mimeType,
        fileName: result.assets?.[0]?.fileName,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      if (validateAvatar(result)) {
        setImage(asset);
      }
    } catch (error: any) {
      console.warn('[Step2] picker failed', error);
      if (
        type === 'camera' &&
        (error?.message?.includes('not available') ||
          error?.message?.includes('Simulator') ||
          error?.message?.includes('Camera'))
      ) {
        Alert.alert(
          t('common.camera_unavailable_title'),
          t('common.camera_unavailable_choose_gallery'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            {
              text: t('common.choose_from_gallery'),
              onPress: () => handlePressed('library'),
            },
          ],
        );
        return;
      }

      if (
        error?.code === 'E_PERMISSION_MISSING' ||
        error?.message?.includes('permission')
      ) {
        showToast({
          type: 0,
          message: t('common.camera_permission_required_message'),
        });
      } else {
        showToast({
          type: 0,
          message: t('common.camera_unavailable_choose_gallery'),
        });
      }
    }
  };

  return (
    <Screen>
      <StepsTopbar />
      <View
        style={{
          flex: 1,
          paddingHorizontal: 18,
          justifyContent: 'space-evenly',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          activeOpacity={0.85}
          style={{
            width: 220,
            height: 220,
            borderRadius: 110,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surfaceMuted,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Image
            style={{ width: '100%', height: '100%' }}
            source={
              image?.uri
                ? { uri: image.uri }
                : user?.avatar
                ? { uri: user.avatar }
                : null
            }
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
          />
          {!image ? (
            <View
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                backgroundColor: colors.backdrop,
              }}
            />
          ) : null}
          {!image ? (
            <Text
              variant="bodySmall"
              weight="bold"
              color="textInverse"
              align="center"
              style={{ position: 'absolute' }}
            >
              {t('onboarding.selfie_click_prompt')}
            </Text>
          ) : null}
        </TouchableOpacity>

        <Button
          label={t('common.next')}
          onPress={handleNext}
          loading={uploading}
          disabled={uploading}
          size="lg"
          fullWidth
          style={{ marginVertical: 16 }}
        />
      </View>

      <Modal
        visible={showModal}
        onClose={() => setShowModal(false)}
        variant="sheet"
      >
        <Button
          label={t('common.take_selfie')}
          onPress={() => {
            setShowModal(false);
            handlePressed('camera');
          }}
          size="lg"
          fullWidth
        />
        <Button
          label={t('common.choose_picture')}
          variant="outline"
          onPress={() => {
            setShowModal(false);
            handlePressed('library');
          }}
          size="lg"
          fullWidth
          style={{ marginTop: 12 }}
        />
      </Modal>
    </Screen>
  );
};

export default Step2;