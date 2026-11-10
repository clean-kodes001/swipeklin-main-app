// src/components/Onboarding/OnboardScreens.tsx
import React, {
  useMemo,
  useRef,
  useState,
  useEffect,
  useCallback,
} from 'react';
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
  AppState,
  AppStateStatus,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Button } from '../../ui';
import type { RootStackParamList } from '../../navigation/types';
import LanguageToggle from '../Shared/LanguageToggle';

const { width, height } = Dimensions.get('window');
type Nav = NativeStackNavigationProp<RootStackParamList, 'Onboard'>;

const AUTO_SLIDE_MS = 3000; // auto-advance every 3 seconds
const RESUME_AFTER_MS = 5000; // resume auto-swipe 5s after manual interaction

export const OnboardScreens: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t, language } = useAppTranslation();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  // --- auto-swipe plumbing ---
  const autoTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userInteracted = useRef(false); // pause auto-swipe after a manual swipe
  const indexRef = useRef(index); // avoid stale closures inside the timer

  const slides = useMemo(
    () => [
      {
        key: 'sparkling',
        eyebrow: t('onboarding.slides.sparkling.eyebrow', {
          defaultValue: 'SPOTLESS HOMES',
        }),
        title: t('onboarding.slides.sparkling.title', {
          defaultValue: 'A clean home,\nevery time',
        }),
        subtitle: t('onboarding.slides.sparkling.subtitle', {
          defaultValue:
            'Book trusted cleaners in minutes and come home to a space that shines.',
        }),
        image:
          'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80',
      },
      {
        key: 'deepclean',
        eyebrow: t('onboarding.slides.deepclean.eyebrow', {
          defaultValue: 'PRO-LEVEL CLEANING',
        }),
        title: t('onboarding.slides.deepclean.title', {
          defaultValue: 'Deep cleaning\ndone right',
        }),
        subtitle: t('onboarding.slides.deepclean.subtitle', {
          defaultValue:
            'From kitchens to bathrooms — our pros handle the tough spots so you don’t have to.',
        }),
        image:
          'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80',
      },
      {
        key: 'trusted',
        eyebrow: t('onboarding.slides.trusted.eyebrow', {
          defaultValue: 'VERIFIED PROS',
        }),
        title: t('onboarding.slides.trusted.title', {
          defaultValue: 'Vetted &\nbackground-checked',
        }),
        subtitle: t('onboarding.slides.trusted.subtitle', {
          defaultValue:
            'Every cleaner is verified, insured, and rated by real customers.',
        }),
        image:
          'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=1200&q=80',
      },
      {
        key: 'flexible',
        eyebrow: t('onboarding.slides.flexible.eyebrow', {
          defaultValue: 'YOUR SCHEDULE',
        }),
        title: t('onboarding.slides.flexible.title', {
          defaultValue: 'Flexible\nscheduling',
        }),
        subtitle: t('onboarding.slides.flexible.subtitle', {
          defaultValue:
            'Same-day, weekly, or one-off visits — you pick what works for you.',
        }),
        image:
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      },
    ],
    [t],
  );

  const isLast = index === slides.length - 1;

  // Keep indexRef in sync with state so the interval reads the latest value.
  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  // Reset interaction flag when language changes (the FlatList remounts).
  useEffect(() => {
    userInteracted.current = false;
  }, [language]);

  const stopAutoSlide = useCallback(() => {
    if (autoTimer.current) {
      clearInterval(autoTimer.current);
      autoTimer.current = null;
    }
  }, []);

  const startAutoSlide = useCallback(() => {
    stopAutoSlide();
    autoTimer.current = setInterval(() => {
      const current = indexRef.current;
      // Stop on the last slide — don't auto-navigate away.
      if (current >= slides.length - 1) {
        stopAutoSlide();
        return;
      }
      listRef.current?.scrollToIndex({
        index: current + 1,
        animated: true,
      });
    }, AUTO_SLIDE_MS);
  }, [slides.length, stopAutoSlide]);

  // Start / restart auto-swipe whenever index or slides change.
  useEffect(() => {
    // Small delay so initialScrollIndex has a layout pass first.
    const t = setTimeout(() => {
      if (!userInteracted.current && index < slides.length - 1) {
        startAutoSlide();
      }
    }, 300);

    return () => {
      clearTimeout(t);
      stopAutoSlide();
    };
  }, [slides, index, startAutoSlide, stopAutoSlide]);

  // Pause when the app goes to background; resume when it comes back.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        if (!userInteracted.current && indexRef.current < slides.length - 1) {
          startAutoSlide();
        }
      } else {
        stopAutoSlide();
      }
    });
    return () => sub.remove();
  }, [slides.length, startAutoSlide, stopAutoSlide]);

  // Clean up resume timer on unmount.
  useEffect(() => {
    return () => {
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, []);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  const onScrollBeginDrag = () => {
    // User is manually swiping — pause auto-advance.
    userInteracted.current = true;
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
    stopAutoSlide();
  };

  const onScrollEndDrag = () => {
    // Resume auto-advance after a period of inactivity, unless on last slide.
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      userInteracted.current = false;
      if (indexRef.current < slides.length - 1) {
        startAutoSlide();
      }
    }, RESUME_AFTER_MS);
  };

  const next = () => {
    if (index < slides.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true });
    } else {
      navigation.replace('Auth');
    }
  };

  return (
    <View style={styles.fullScreen}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      <FlatList
        // Remount the list on language change so FlatList doesn't keep the
        // old cell contents cached by key. Without this, tapping FR/EN leaves
        // the currently visible slide showing the previous language's text.
        key={`onboarding-${language}`}
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={onScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyExtractor={s => s.key}
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({
          length: width,
          offset: width * i,
          index: i,
        })}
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

      {/* Language toggle — top-left */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + 12,
          left: 24,
        }}
        pointerEvents="box-none"
      >
        <LanguageToggle
          style={{
            backgroundColor: 'rgba(0,0,0,0.5)',
          }}
        />
      </View>

      {/* Skip — top-right */}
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
            {t('onboarding.skip', { defaultValue: 'Skip' })}
          </RNText>
        </TouchableOpacity>
      </View>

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
          label={
            isLast
              ? t('onboarding.get_started', { defaultValue: 'Get started' })
              : t('onboarding.next', { defaultValue: 'Next' })
          }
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