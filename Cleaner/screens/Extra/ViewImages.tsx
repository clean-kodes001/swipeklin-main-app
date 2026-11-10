// Cleaner/screens/Extra/ViewImages.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import ImageView from 'react-native-image-viewing';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';

import { useTheme } from '@theme';
import { deletePropertyImage } from '../../store/actions/dashboard/deletePropertyImage';

const ViewImages: React.FC = () => {
  const { theme } = useTheme();
  const { colors } = theme;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch<any>();
  const { images, type, startIndex } = route.params;
  const { deletingPropertyImage } = useSelector((s: any) => s.user);
  const acceptedCleanRequest = useSelector((s: any) => s.user.acceptedCleanRequest);

  const normalizedImages = useMemo(() => {
    const raw = Array.isArray(images) ? images : [];
    const normalizeUri = (r: any) => {
      if (!r || typeof r !== 'string') return null;
      let uri = r.trim();
      if (!uri) return null;
      if (uri.startsWith('//')) uri = `https:${uri}`;
      else if (uri.startsWith('www.')) uri = `https://${uri}`;
      else if (uri.startsWith('/')) uri = `file://${uri}`;
      if (uri.startsWith('http://') || uri.startsWith('https://')) uri = encodeURI(uri);
      return uri;
    };
    return raw
      .map((img: any) => {
        if (typeof img === 'string') {
          const uri = normalizeUri(img);
          return uri ? { uri } : null;
        }
        const uri = normalizeUri(img?.uri) || normalizeUri(img?.url) || normalizeUri(img?.link);
        return uri ? { uri } : null;
      })
      .filter(Boolean);
  }, [images]);

  const [currentImage, setCurrentImage] = useState(
    typeof startIndex === 'number' && Number.isFinite(startIndex) ? startIndex : 0,
  );

  const clamped = normalizedImages.length
    ? Math.min(Math.max(currentImage || 0, 0), normalizedImages.length - 1)
    : 0;

  useEffect(() => {
    if (currentImage !== clamped) setCurrentImage(clamped);
  }, [clamped, currentImage]);

  const handleDelete = useCallback(() => {
    if (!acceptedCleanRequest?.status) return;
    const uri = normalizedImages?.[clamped]?.uri;
    if (!uri) return;
    const formData = new FormData();
    formData.append('status', String(acceptedCleanRequest.status));
    formData.append('images_time', 'start');
    formData.append('images_delete', uri);
    dispatch(
      deletePropertyImage({
        payload: formData,
        cb: () => navigation.goBack(),
      }),
    );
  }, [acceptedCleanRequest?.status, clamped, dispatch, navigation, normalizedImages]);

  return (
    <ImageView
      images={normalizedImages}
      imageIndex={clamped}
      visible
      onImageIndexChange={(i) => setCurrentImage(i)}
      onRequestClose={() => navigation.goBack()}
      FooterComponent={() => (
        <View style={{ justifyContent: 'center', paddingVertical: 12, alignItems: 'center' }}>
          {type === 2 ? (
            <TouchableOpacity
              disabled={deletingPropertyImage}
              onPress={handleDelete}
            >
              {deletingPropertyImage ? (
                <ActivityIndicator color={colors.textInverse} />
              ) : (
                <MaterialCommunityIcons name="delete" color={colors.textInverse} size={40} />
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    />
  );
};

export default ViewImages;