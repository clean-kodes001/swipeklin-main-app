// src/screens/extra/ViewImages.tsx
import React, { useCallback, useState } from 'react';
import {
  View,
  Image,
  FlatList,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text } from '@ui';
import { useAppTranslation } from '../../i18n';
import type { MainStackParamList } from '../../navigation/types';
import type { RootState, AppDispatch } from '../../state/store';
import { deletePropertyImage } from '../../state/actions/dashboard';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

type Nav = NativeStackNavigationProp<MainStackParamList, 'ViewImages'>;
type Route = RouteProp<MainStackParamList, 'ViewImages'>;

/**
 * Full-screen image viewer.
 *
 * Route params:
 *   images:     [{ uri }] — already normalized
 *   startIndex: index to open on (default 0)
 *   type:       2 = deletable (property images), otherwise read-only
 *
 * If `type === 2` and the current image is a URL of an already-uploaded
 * property photo, a delete button appears in the bottom bar.
 */
export default function ViewImagesScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const accepted = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const isDeleting = useSelector((s: RootState) => s.user.pending);

  const images = route.params.images ?? [];
  const startIndex = route.params.startIndex ?? 0;
  const type = route.params.type;

  const [current, setCurrent] = useState(startIndex);

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: { index: number | null }[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setCurrent(viewableItems[0].index);
      }
    },
    [],
  );

  const viewabilityConfig = { itemVisiblePercentThreshold: 60 };

  const handleDelete = () => {
    const targetUri = images[current]?.uri;
    if (!targetUri || !accepted) return;

    Alert.alert(
      t('common.delete', { defaultValue: 'Delete photo?' }),
      t('history.no_images', {
        defaultValue: 'This photo will be removed from the job record.',
      }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('common.delete', { defaultValue: 'Delete' }),
          style: 'destructive',
          onPress: () => {
            dispatch(deletePropertyImage({ uri: targetUri }));
            navigation.goBack();
          },
        },
      ],
    );
  };

  if (images.length === 0) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#000',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Feather name="image" size={48} color="#666" />
        <Text
          variant="body"
          style={{ color: '#999', marginTop: spacing.md }}
        >
          {t('history.no_images', { defaultValue: 'No images' })}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {/* ── Top bar ─────────────────────────────────────── */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + spacing.sm,
          left: spacing.md,
          right: spacing.md,
          zIndex: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        pointerEvents="box-none"
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={12}
          activeOpacity={0.75}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(0,0,0,0.5)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="x" size={20} color="#FFFFFF" />
        </TouchableOpacity>

        {images.length > 1 && (
          <View
            style={{
              paddingHorizontal: spacing.md,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: 'rgba(0,0,0,0.5)',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
              {current + 1} / {images.length}
            </Text>
          </View>
        )}

        <View style={{ width: 40 }} />
      </View>

      {/* ── Swipeable images ─────────────────────────────── */}
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={Math.min(startIndex, images.length - 1)}
        getItemLayout={(_, i) => ({
          length: SCREEN_W,
          offset: SCREEN_W * i,
          index: i,
        })}
        keyExtractor={(img, i) => `${img.uri}-${i}`}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => navigation.goBack()}
            style={{
              width: SCREEN_W,
              height: SCREEN_H,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Image
              source={{ uri: item.uri }}
              style={{ width: SCREEN_W, height: SCREEN_H * 0.7 }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        )}
      />

      {/* ── Bottom actions (delete only when editable) ───── */}
      {type === 2 && (
        <View
          style={{
            position: 'absolute',
            bottom: insets.bottom + spacing.lg,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <TouchableOpacity
            onPress={handleDelete}
            disabled={isDeleting}
            activeOpacity={0.8}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.sm + 2,
              borderRadius: 24,
              backgroundColor: 'rgba(220, 38, 38, 0.9)',
            }}
          >
            {isDeleting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Feather name="trash-2" size={16} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '600' }}>
                  {t('common.delete', { defaultValue: 'Delete photo' })}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}