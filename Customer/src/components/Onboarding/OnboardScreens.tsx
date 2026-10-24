// src/components/Onboarding/OnboardScreens.tsx
import React, { useRef, useState } from 'react';
import {
  View,
  FlatList,
  ScrollView,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Text as RNText,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Button } from '../../ui';
import type { RootStackParamList } from '../../navigation/types';

const { width, height } = Dimensions.get('window');
type Nav = NativeStackNavigationProp<RootStackParamList, 'Onboard'>;

export const OnboardScreens: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const slides = [
    {
      key: 'sparkling',
      eyebrow: 'SPOTLESS HOMES',
      title: 'A clean home,\nevery time',
      subtitle:
        'Book trusted cleaners in minutes and come home to a space that shines.',
      image:
        'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'deepclean',
      eyebrow: 'PRO-LEVEL CLEANING',
      title: 'Deep cleaning\ndone right',
      subtitle:
        'From kitchens to bathrooms — our pros handle the tough spots so you don’t have to.',
      image:
        'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'trusted',
      eyebrow: 'VERIFIED PROS',
      title: 'Vetted &\nbackground-checked',
      subtitle:
        'Every cleaner is verified, insured, and rated by real customers.',
      image:
        'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=1200&q=80',
    },
    {
      key: 'flexible',
      eyebrow: 'YOUR SCHEDULE',
      title: 'Flexible\nscheduling',
      subtitle:
        'Same-day, weekly, or one-off visits — you pick what works for you.',
      image:
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  const isLast = index === slides.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  const next = () => {
    if (index < slides.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true });
    } else {
      navigation.replace('Auth');
    }
  };

  // ── Carousel screen — SCROLLABLE + SWIPEABLE ─────────────
  return (
    <View style={styles.fullScreen}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyExtractor={(s) => s.key}
        renderItem={({ item }) => (
          <ScrollView
            style={{ width, height }}
            contentContainerStyle={{
              width,
              minHeight: height,
            }}
            showsVerticalScrollIndicator={false}
            bounces
          >
            <View style={{ width, height, backgroundColor: '#000' }}>
              <Image
                source={{ uri: item.image }}
                style={StyleSheet.absoluteFillObject}
                contentFit="cover"
                transition={300}
                cachePolicy="memory-disk"
              />
              <View
                style={[
                  StyleSheet.absoluteFillObject,
                  { backgroundColor: 'rgba(0,0,0,0.3)' },
                ]}
              />
              <LinearGradient
                colors={[
                  'transparent',
                  'rgba(0,0,0,0.55)',
                  'rgba(0,0,0,0.85)',
                  '#000000',
                ]}
                locations={[0, 0.35, 0.75, 1]}
                style={styles.bottomGradient}
                pointerEvents="none"
              />

              {/* Text block inside the slide */}
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 180 + Math.max(insets.bottom, 24),
                  paddingHorizontal: 24,
                }}
              >
                <RNText
                  style={{
                    color: 'rgba(255,255,255,0.7)',
                    fontSize: 11,
                    fontWeight: '700',
                    letterSpacing: 1.2,
                    marginBottom: 8,
                    fontFamily: 'poppins-semibold',
                  }}
                >
                  {item.eyebrow}
                </RNText>
                <RNText
                  style={{
                    color: '#FFFFFF',
                    fontSize: 32,
                    lineHeight: 38,
                    fontWeight: '700',
                    marginBottom: 8,
                    fontFamily: 'poppins-bold',
                  }}
                >
                  {item.title}
                </RNText>
                <RNText
                  style={{
                    color: 'rgba(255,255,255,0.75)',
                    fontSize: 14,
                    lineHeight: 21,
                    fontFamily: 'poppins',
                  }}
                >
                  {item.subtitle}
                </RNText>
              </View>
            </View>
          </ScrollView>
        )}
      />

      {/* Skip */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + 12,
          right: 24,
        }}
        pointerEvents="box-none"
      >
        <TouchableOpacity
          onPress={() => navigation.replace('Auth')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderRadius: 18,
            backgroundColor: 'rgba(0,0,0,0.5)',
          }}
        >
          <RNText
            style={{
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: '500',
              fontFamily: 'poppins-medium',
            }}
          >
            {t('onboarding.skip')}
          </RNText>
        </TouchableOpacity>
      </View>

      {/* Fixed bottom controls: dots + button */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 24,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 20,
          }}
        >
          {slides.map((_, i) => (
            <View
              key={i}
              style={{
                height: 4,
                width: i === index ? 28 : 4,
                borderRadius: 2,
                marginRight: 6,
                backgroundColor:
                  i === index ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
              }}
            />
          ))}
        </View>

        <Button
          label={isLast ? 'Get started' : t('onboarding.next')}
          onPress={next}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  bottomGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: height * 0.65,
  },
});

export default OnboardScreens;