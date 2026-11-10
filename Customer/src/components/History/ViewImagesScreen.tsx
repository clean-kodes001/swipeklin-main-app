// Customer/src/components/History/ViewImagesScreen.tsx
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  FlatList,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@ui';

export default function ViewImagesScreen() {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const images: { uri: string }[] = route.params?.images ?? [];
  const startIndex: number = route.params?.startIndex ?? 0;

  const [index, setIndex] = useState(startIndex);
  const listRef = useRef<FlatList<{ uri: string }>>(null);

  return (
    <Screen padded={false}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <FlatList
          ref={listRef}
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={startIndex}
          getItemLayout={(_, i) => ({
            length: width,
            offset: width * i,
            index: i,
          })}
          onScrollToIndexFailed={info => {
            // Fallback: scroll to the offset directly, then retry.
            const offset = info.index * width;
            listRef.current?.scrollToOffset({ offset, animated: false });
            setTimeout(() => {
              listRef.current?.scrollToIndex({
                index: info.index,
                animated: false,
              });
            }, 100);
          }}
          onMomentumScrollEnd={e =>
            setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
          }
          renderItem={({ item }) => (
            <View
              style={{
                width,
                height,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                source={{ uri: item.uri }}
                style={{ width, height: height * 0.8 }}
                resizeMode="contain"
              />
            </View>
          )}
          keyExtractor={(it, i) => `${it.uri}-${i}`}
        />

        {/* Close button — respects safe area */}
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={{
            position: 'absolute',
            top: insets.top + 12,
            right: 16,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(0,0,0,0.55)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="x" size={22} color="#fff" />
        </Pressable>

        {/* Counter — respects bottom safe area */}
        {images.length > 1 && (
          <View
            style={{
              position: 'absolute',
              bottom: insets.bottom + 20,
              alignSelf: 'center',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: 'rgba(0,0,0,0.6)',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
              {index + 1} / {images.length}
            </Text>
          </View>
        )}

        {/* Empty state — defensive, in case images is empty */}
        {images.length === 0 && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 13 }}>
              No images
            </Text>
          </View>
        )}
      </View>
    </Screen>
  );
}