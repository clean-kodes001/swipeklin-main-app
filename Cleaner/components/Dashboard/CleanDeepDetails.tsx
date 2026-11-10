// Cleaner/components/Dashboard/CleanDeepDetails.tsx
import React from 'react';
import {
  Alert,
  Image,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import { uploadPropertyImages } from '../../store/actions/dashboard/uploadPropertyImages';
import { markPhotoUnavailable } from '../../store/reducer/userSlice';
import PropertyImageStrip from './PropertyImageStrip';
import { showToast } from '../../utils/showToast';
import { calcTime } from '../../utils/timeformatter';

const MAX_IMAGE_BYTES = 9 * 1024 * 1024;

const CleanDeepDetails: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<any>();

  const data = useSelector((s: any) => s.user.cleanRequest);
  const walkThroughState = useSelector((s: any) => s.user.walkThroughState);
  const livePosition = useSelector((s: any) => s.user.livePosition);
  const acceptedCleanRequest = useSelector((s: any) => s.user.acceptedCleanRequest);
  const photoUploads = useSelector((s: any) => s.user.photoUploads);

  const formattedCleanData =
    data?.clean_amend?.status === 1
      ? data?.clean_amend
      : data?.clean_amend_oldest?.status === 1
      ? data?.clean_amend_oldest
      : data;

  const buildUploadFormData = (uri: string, capturePosition: any) => {
    const filename = uri.split('/').pop() ?? `image_${Date.now()}.jpg`;
    const match = /\.(\w+)$/.exec(filename);
    const ext = match?.[1] || 'jpg';
    const mimeType = match ? `image/${match[1]}` : 'image/jpeg';
    const formData = new FormData();
    formData.append('status', String(acceptedCleanRequest?.status ?? ''));
    formData.append('images_time', 'start');
    formData.append('image', { uri, name: `image.${ext}`, type: mimeType } as any);
    if (capturePosition?.lat && capturePosition?.lng) {
      formData.append('lat', String(capturePosition.lat));
      formData.append('lng', String(capturePosition.lng));
      formData.append(
        'accuracy_m',
        String(Math.round(capturePosition.accuracy ?? 100)),
      );
    }
    return formData;
  };

  const processImage = (asset: ImagePicker.ImagePickerAsset) => {
    if (asset?.fileSize && asset.fileSize > MAX_IMAGE_BYTES) {
      Alert.alert(
        t('toasts.file_size_error_title'),
        t('toasts.file_max_9mb', {
          defaultValue: 'The file must not be more than 9MB.',
        }),
      );
      return;
    }
    if (!acceptedCleanRequest?.status) {
      showToast({ type: 0, message: t('common.unable_upload_property_images') });
      return;
    }

    // Normalize URI for FormData upload:
    //   - Android: keep as-is (content:// or file:// both work)
    //   - iOS: strip file:// — the server rejects it
    const uri =
      Platform.OS === 'android' ? asset.uri : asset.uri.replace('file://', '');

    const capturePosition = livePosition
      ? {
          lat: livePosition.lat,
          lng: livePosition.lng,
          accuracy: livePosition.accuracy,
        }
      : null;

    dispatch(
      uploadPropertyImages({
        data: buildUploadFormData(uri, capturePosition),
        localId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        uri,
        capturePosition,
      } as any),
    );
  };

  const handleRetryPhoto = (entry: any) => {
    Image.getSize(
      entry.uri,
      () => {
        dispatch(
          uploadPropertyImages({
            data: buildUploadFormData(entry.uri, entry.capturePosition),
            localId: entry.localId,
            uri: entry.uri,
            capturePosition: entry.capturePosition,
          } as any),
        );
      },
      () => dispatch(markPhotoUnavailable(entry.localId)),
    );
  };

  const handleLaunchGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast({
        type: 0,
        message: t('common.photo_library_permission_required', {
          defaultValue: 'Photo library permission is required.',
        }),
      });
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
        selectionLimit: 1,
      });
      if (result.canceled || !result.assets?.[0]) return;
      processImage(result.assets[0]);
    } catch {
      showToast({ type: 0, message: t('common.unable_open_gallery') });
    }
  };

  const handleUploadImage = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_required_title'),
        t('common.camera_permission_required_message'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('common.choose_from_gallery'), onPress: handleLaunchGallery },
        ],
      );
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
        cameraType: ImagePicker.CameraType.back,
      });

      if (result.canceled || !result.assets?.[0]) return;
      processImage(result.assets[0]);
    } catch (error: any) {
      // Camera unavailable (simulator, hardware failure) — offer gallery fallback
      if (
        error?.message?.includes('not available') ||
        error?.message?.includes('Simulator') ||
        error?.code === 'ERR_CAMERA_UNAVAILABLE'
      ) {
        Alert.alert(
          t('common.camera_unavailable_title'),
          t('common.camera_unavailable_choose_gallery'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('common.choose_from_gallery'), onPress: handleLaunchGallery },
          ],
        );
        return;
      }
      showToast({ type: 0, message: t('common.unable_access_camera') });
    }
  };

  const handleDisplayImages = (images: string[], startIndex = 0) => {
    const _images = images.map((image) => ({ uri: image }));
    navigation.navigate('viewimages', { images: _images, type: 2, startIndex });
  };

  return (
    <>
      <View style={styles.detailsItemQuantity}>
        <View style={styles.detailsItemInner}>
          <Text variant="caption" color="textSecondary">
            {t('cleanerDashboard.type_of_cleaning')}
          </Text>
          <Text variant="body" weight="semibold">{data?.clean_type?.name}</Text>
        </View>
        <View style={styles.detailsItemInner}>
          <Text variant="caption" color="textSecondary">
            {t('cleanDetails.no_of_cleaners')}
          </Text>
          <Text variant="body" weight="semibold">{data?.cleaners}</Text>
        </View>
        <View style={styles.detailsItemInner}>
          <Text variant="caption" color="textSecondary">
            {t('cleanerDashboard.estimated_pay')}
          </Text>
          <Text variant="body" weight="semibold">
            {data?.country?.currency || 'CAD $'}{' '}
            {Number(data?.estimated_clean_duration_amount).toFixed(2)}
          </Text>
        </View>
        <View style={styles.detailsItemInner}>
          <Text variant="caption" color="textSecondary">
            {t('cleanDetails.estimated_time')}
          </Text>
          <Text variant="body" weight="semibold">
            {calcTime(formattedCleanData?.duration)}
          </Text>
        </View>

        {walkThroughState ||
        (acceptedCleanRequest &&
          acceptedCleanRequest?.status !== 1 &&
          acceptedCleanRequest?.status !== 3) ? (
          <View style={[styles.detailsItemInner, { width: '100%' }]}>
            <TouchableOpacity style={{ gap: 8 }} onPress={handleUploadImage}>
              <Text variant="bodySmall" color="primary" weight="semibold">
                {t('cleanDetails.take_property_images')}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="camera" size={26} color={colors.primary} />
              </View>
            </TouchableOpacity>
            <PropertyImageStrip
              serverImages={acceptedCleanRequest?.clean?.images_link || []}
              uploads={photoUploads}
              onPressServerImage={(index: number) =>
                handleDisplayImages(
                  acceptedCleanRequest?.clean?.images_link,
                  index,
                )
              }
              onRetry={handleRetryPhoto}
            />
          </View>
        ) : null}
      </View>

      <View style={[styles.detailsItemQuantity, { paddingBottom: 0 }]}>
        {[
          ['bedrooms', formattedCleanData?.bedrooms],
          ['washrooms', formattedCleanData?.washrooms],
          ['kitchens', formattedCleanData?.kitchens],
          ['other_rooms', formattedCleanData?.otherrooms],
          ['living_family_rooms', formattedCleanData?.livingrooms],
          ['dinning_rooms', formattedCleanData?.dinningrooms],
          ['laundry_rooms', formattedCleanData?.laundryrooms],
          ['office_den_rooms', formattedCleanData?.officerooms],
        ].map(([key, value]) => (
          <View key={key as string} style={styles.detailsItemInner}>
            <Text variant="caption" color="textSecondary">
              {t(`cleanDetails.${key}`)}
            </Text>
            <Text variant="body" weight="semibold">
              {value ?? 0}
            </Text>
          </View>
        ))}

        <View style={[styles.detailsItem, styles.detailsItemQuantity, { width: '100%' }]}>
          <View style={{ width: '100%' }}>
            <Text variant="bodySmall" weight="bold">
              {t('cleanDetails.extras_header')}
            </Text>
          </View>
          {[
            ['refrigerator', formattedCleanData?.extras?.refridgerator],
            ['stove', formattedCleanData?.extras?.stove],
            ['dish_washer', formattedCleanData?.extras?.dish_washer],
            ['microwave', formattedCleanData?.extras?.microwave],
          ].map(([key, value]) => (
            <View key={key as string} style={styles.detailsItemInner}>
              <Text variant="caption" color="textSecondary">
                {t(`cleanDetails.${key}`)}
              </Text>
              <Text variant="body" weight="semibold">
                {value ?? 0}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.detailsItem}>
        <View style={styles.detailsItemInner}>
          <Text variant="caption" color="textSecondary">
            {t('cleanerDashboard.note')}
          </Text>
          <Text variant="body" weight="semibold">
            {formattedCleanData?.notes}
          </Text>
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  detailsItem: {
    gap: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.08)',
  },
  detailsItemInner: {
    gap: 4,
    flex: 1,
    minWidth: 130,
  },
  detailsItemQuantity: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.08)',
  },
});

export default CleanDeepDetails;