// src/screens/dashboard/PropertyImageStrip.tsx
import React from 'react';
import { View, Image, TouchableOpacity, Alert } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text, Card } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { RootState, AppDispatch } from '../../state/store';
import { uploadPropertyImages, deletePropertyImage } from '../../state/actions/dashboard';

export default function PropertyImageStrip() {
  const dispatch = useDispatch<AppDispatch>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const images = acceptedClean?.clean?.images_link ?? [];

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
        t('profile.documents.permDenied', {
          defaultValue: 'Enable photo library access in Settings.',
        }),
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      dispatch(
        uploadPropertyImages({
          uri: result.assets[0].uri,
          id: acceptedClean?.id ?? '',
        }),
      );
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      dispatch(
        uploadPropertyImages({
          uri: result.assets[0].uri,
          id: acceptedClean?.id ?? '',
        }),
      );
    }
  };

  const handleDelete = (uri: string) => {
    Alert.alert(
      t('common.delete', { defaultValue: 'Delete photo?' }),
      undefined,
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('common.delete', { defaultValue: 'Delete' }),
          style: 'destructive',
          onPress: () => dispatch(deletePropertyImage({ uri })),
        },
      ],
    );
  };

  return (
    <Card>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: spacing.sm,
        }}
      >
        <Text
          variant="caption"
          color="textMuted"
          style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
        >
          {t('cleanDetails.take_property_images', { defaultValue: 'Property photos' })}
        </Text>
        <Text variant="caption" color="textMuted">
          {images.length} {t('cleanDetails.photos_uploaded_count', { defaultValue: 'photo(s)' })}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {images.map((uri) => (
          <TouchableOpacity
            key={uri}
            onLongPress={() => handleDelete(uri)}
            activeOpacity={0.85}
            style={{
              width: 80,
              height: 80,
              borderRadius: radius.sm,
              overflow: 'hidden',
              backgroundColor: colors.surfaceMuted,
            }}
          >
            <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          onPress={takePhoto}
          activeOpacity={0.75}
          style={{
            width: 80,
            height: 80,
            borderRadius: radius.sm,
            backgroundColor: `${colors.primary}0F`,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          <Feather name="camera" size={20} color={colors.primary} />
          <Text variant="caption" color="primary" style={{ fontSize: 10 }}>
            {t('documents.camera', { defaultValue: 'Camera' })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={pickImage}
          activeOpacity={0.75}
          style={{
            width: 80,
            height: 80,
            borderRadius: radius.sm,
            backgroundColor: colors.surfaceMuted,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
          }}
        >
          <Feather name="image" size={20} color={colors.textMuted} />
          <Text variant="caption" color="textMuted" style={{ fontSize: 10 }}>
            {t('documents.upload', { defaultValue: 'Upload' })}
          </Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
}