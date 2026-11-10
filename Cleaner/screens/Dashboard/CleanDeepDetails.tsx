// Cleaner/components/Dashboard/CleanDeepDetails.jsx
import React from 'react';
import {
  Alert,
  Image,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
  PermissionsAndroid,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigation} from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import {useTranslation} from 'react-i18next';
import {MaterialCommunityIcons} from '@expo/vector-icons';

import {colors} from '../../config/colors';
import Text from '../../components/Shared/Text';
import PropertyImageStrip from '../../components/Dashboard/PropertyImageStrip';
import {calcTime} from '../../utils/timeformatter';
import {uploadPropertyImages} from '../../store/actions/dashboard/uploadPropertyImages';
import {markPhotoUnavailable} from '../../store/reducer/userSlice';
import {showToast} from '../../utils/showToast';
import {useTheme} from '@theme';

// ── Theme palette ──────────────────────────────────────────────────────
const usePalette = () => {
  const {theme} = useTheme();
  const isDark = !!theme?.isDark;
  const c = theme?.colors ?? {};
  return {
    isDark,
    label: c.textSecondary ?? (isDark ? '#B4B7C9' : '#525354'),
    value: c.textPrimary ?? (isDark ? '#F5F6FA' : '#0B071B'),
    primary: c.primary ?? c.brandPrimary ?? '#286AB8',
    divider: c.divider ?? c.borderColor ?? (isDark ? '#232739' : '#E4E4EA'),
  };
};

const CleanDeepDetails = () => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const palette = usePalette();

  // ── Unified clean object (incoming OR accepted) ──────────────────────
  const acceptedCleanRequest = useSelector((s) => s.user.acceptedCleanRequest);
  const cleanRequestFromStore = useSelector((s) => s.user.cleanRequest);
  const walkThroughState = useSelector(
    (s) => s.user.cleanRequest?.images_time?.start,
  );
  const livePosition = useSelector((s) => s.user.livePosition);
  const photoUploads = useSelector((s) => s.user.photoUploads);

  const data =
    cleanRequestFromStore ??
    acceptedCleanRequest?.clean ??
    acceptedCleanRequest ??
    null;

  const formattedCleanData =
    data?.clean_amend?.status === 1
      ? data?.clean_amend
      : data?.clean_amend_oldest?.status === 1
      ? data?.clean_amend_oldest
      : data;

  const requestCameraPermission = async () => {
    if (Platform.OS !== 'android') return true;
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Camera Permission',
          message: t('common.camera_permission_message', {
            defaultValue: 'We need camera access to photograph the property.',
          }),
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn('Camera permission error:', err);
      return false;
    }
  };

  const buildUploadFormData = (uri, capturePosition) => {
    const filename = uri.split('/').pop();
    const match = /\.(\w+)$/.exec(filename);
    const ext = match?.[1] || 'jpg';
    const mimeType = match ? `image/${match[1]}` : 'image/jpeg';

    const formData = new FormData();
    formData.append('status', String(acceptedCleanRequest?.status ?? ''));
    formData.append('images_time', 'start');
    formData.append('image', {uri, name: `image.${ext}`, type: mimeType});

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

  const processImage = (asset) => {
    if (asset?.fileSize && asset.fileSize > 9 * 1024 * 1024) {
      Alert.alert(
        t('toasts.file_size_error_title', {defaultValue: 'File size error'}),
        t('toasts.file_size_error_message', {
          defaultValue: 'The file must not be more than 9MB.',
        }),
      );
      return;
    }
    if (!acceptedCleanRequest?.status) {
      showToast({
        type: 0,
        message: t('common.unable_upload_property_images', {
          defaultValue: 'Unable to upload property images right now.',
        }),
      });
      return;
    }
    const uri = asset.uri;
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
      }),
    );
  };

  const handleRetryPhoto = (entry) => {
    Image.getSize(
      entry.uri,
      () =>
        dispatch(
          uploadPropertyImages({
            data: buildUploadFormData(entry.uri, entry.capturePosition),
            localId: entry.localId,
            uri: entry.uri,
            capturePosition: entry.capturePosition,
          }),
        ),
      () => dispatch(markPhotoUnavailable(entry.localId)),
    );
  };

  const handleLaunchGallery = async () => {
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
      showToast({
        type: 0,
        message: t('common.unable_open_gallery', {
          defaultValue: 'Unable to open your gallery.',
        }),
      });
    }
  };

  const handleUploadImage = async () => {
    if (Platform.OS === 'android') {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) {
        showToast({
          type: 0,
          message: t('common.camera_permission_required', {
            defaultValue: 'Camera permission is required.',
          }),
        });
        return;
      }
    }
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          t('common.camera_permission_required_title', {
            defaultValue: 'Camera permission required',
          }),
          t('common.camera_permission_required_message', {
            defaultValue:
              'Please allow camera access to take a photo, or choose one from your gallery.',
          }),
          [
            {text: t('common.cancel', {defaultValue: 'Cancel'}), style: 'cancel'},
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
        quality: 0.8,
        allowsEditing: false,
        cameraType: ImagePicker.CameraType.back,
      });
      if (result.canceled || !result.assets?.[0]) return;
      processImage(result.assets[0]);
    } catch (error) {
      if (
        error?.message?.includes('not available') ||
        error?.message?.includes('Simulator') ||
        error?.code === 'ERR_CAMERA_UNAVAILABLE'
      ) {
        Alert.alert(
          t('common.camera_unavailable_title', {
            defaultValue: 'Camera not available',
          }),
          t('common.camera_unavailable_choose_gallery', {
            defaultValue:
              'The camera is not available on this device. Choose a photo from your gallery instead.',
          }),
          [
            {text: t('common.cancel', {defaultValue: 'Cancel'}), style: 'cancel'},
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
      showToast({
        type: 0,
        message: t('common.unable_access_camera', {
          defaultValue: 'Unable to access the camera.',
        }),
      });
    }
  };

  const handleDisplayImages = (images, startIndex = 0) => {
    const _images = (images || []).map((uri) => ({uri}));
    navigation.navigate('viewimages', {images: _images, type: 2, startIndex});
  };

  return (
    <>
      <View
        style={[
          styles.detailsItem,
          styles.detailsItemQuantity,
          {borderTopColor: palette.divider},
        ]}>
        <View style={styles.detailsItemInner}>
          <Text color={palette.label} fontType={'roboto'} style={{fontSize: 12}}>
            {t('cleanerDashboard.type_of_cleaning')}
          </Text>
          <Text
            color={palette.value}
            fontType={'roboto'}
            semibold
            style={{fontSize: 16}}>
            {data?.clean_type?.name ?? '—'}
          </Text>
        </View>
        <View style={styles.detailsItemInner}>
          <Text color={palette.label} fontType={'roboto'} style={{fontSize: 12}}>
            {t('cleanDetails.no_of_cleaners')}
          </Text>
          <Text
            color={palette.value}
            fontType={'roboto'}
            semibold
            style={{fontSize: 16}}>
            {data?.cleaners ?? '—'}
          </Text>
        </View>
        <View style={styles.detailsItemInner}>
          <Text color={palette.label} fontType={'roboto'} style={{fontSize: 12}}>
            {t('cleanerDashboard.estimated_pay')}
          </Text>
          <Text
            color={palette.value}
            fontType={'roboto'}
            semibold
            style={{fontSize: 16}}>
            {data?.country?.currency || 'CAD $'}{' '}
            {Number(data?.estimated_clean_duration_amount ?? 0).toFixed(2)}
          </Text>
        </View>
        <View style={styles.detailsItemInner}>
          <Text color={palette.label} fontType={'roboto'} style={{fontSize: 12}}>
            {t('cleanDetails.estimated_time')}
          </Text>
          <Text
            color={palette.value}
            fontType={'roboto'}
            semibold
            style={{fontSize: 16}}>
            {calcTime(formattedCleanData?.duration)}
          </Text>
        </View>

        {walkThroughState ||
        (acceptedCleanRequest &&
          acceptedCleanRequest?.status !== 1 &&
          acceptedCleanRequest?.status !== 3) ? (
          <View style={[styles.detailsItemInner, {width: '100%'}]}>
            <TouchableOpacity style={{gap: 8}} onPress={handleUploadImage}>
              <Text
                color={palette.primary}
                fontType={'roboto'}
                semibold
                style={{fontSize: 14}}>
                {t('cleanDetails.take_property_images')}
              </Text>
              <View
                style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                <MaterialCommunityIcons
                  color={palette.primary}
                  name="camera-outline"
                  size={30}
                />
              </View>
            </TouchableOpacity>
            <PropertyImageStrip
              serverImages={acceptedCleanRequest?.clean?.images_link || []}
              uploads={photoUploads}
              onPressServerImage={(index) =>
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

      <View
        style={[
          styles.detailsItem,
          styles.detailsItemQuantity,
          {paddingBottom: 0, borderTopColor: palette.divider},
        ]}>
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
          <View key={key} style={styles.detailsItemInner}>
            <Text
              color={palette.label}
              fontType={'roboto'}
              style={{fontSize: 12}}>
              {t(`cleanDetails.${key}`)}
            </Text>
            <Text
              color={palette.value}
              fontType={'roboto'}
              semibold
              style={{fontSize: 16}}>
              {value ?? 0}
            </Text>
          </View>
        ))}

        <View
          style={[
            styles.detailsItem,
            styles.detailsItemQuantity,
            {borderTopColor: palette.divider},
          ]}>
          <View style={{width: '100%'}}>
            <Text
              color={palette.value}
              fontType={'roboto'}
              bold
              style={{fontSize: 14}}>
              {t('cleanDetails.extras_header')}
            </Text>
          </View>
          {[
            ['refrigerator', formattedCleanData?.extras?.refridgerator],
            ['stove', formattedCleanData?.extras?.stove],
            ['dish_washer', formattedCleanData?.extras?.dish_washer],
            ['microwave', formattedCleanData?.extras?.microwave],
          ].map(([key, value]) => (
            <View key={key} style={styles.detailsItemInner}>
              <Text
                color={palette.label}
                fontType={'roboto'}
                style={{fontSize: 12}}>
                {t(`cleanDetails.${key}`)}
              </Text>
              <Text
                color={palette.value}
                fontType={'roboto'}
                semibold
                style={{fontSize: 16}}>
                {value ?? 0}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[styles.detailsItem, {borderTopColor: palette.divider}]}>
        <View style={styles.detailsItemInner}>
          <Text color={palette.label} fontType={'roboto'} style={{fontSize: 12}}>
            {t('cleanerDashboard.note')}
          </Text>
          <Text
            color={palette.value}
            fontType={'roboto'}
            semibold
            style={{fontSize: 16}}>
            {formattedCleanData?.notes || '—'}
          </Text>
        </View>
      </View>
    </>
  );
};

export default CleanDeepDetails;

// StyleSheet only holds layout — all colors are applied inline via palette
// so they can respond to dark mode.
const styles = StyleSheet.create({
  detailsItem: {
    gap: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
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
  },
});