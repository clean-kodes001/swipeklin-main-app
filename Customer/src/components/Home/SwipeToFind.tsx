// src/components/Home/SwipeToFind.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '../../ui';

interface Props {
  label?: string;
  onComplete: () => void;
  disabled?: boolean;
}

const TRACK_H = 64;
const KNOB = 56;
const PAD = 4;
const getMaxTravel = (trackW: number) => trackW - KNOB - PAD * 2;

export const SwipeToFind: React.FC<Props> = ({ label, onComplete, disabled }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, radius, shadows } = theme;

  const [trackW, setTrackW] = useState(0);
  const maxTravel = useMemo(() => getMaxTravel(trackW), [trackW]);

  const translateX = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const textShimmer = useRef(new Animated.Value(0)).current;
  const completedRef = useRef(false);

  // Pulse the knob continuously
  useEffect(() => {
    if (disabled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [disabled, pulse]);

  // Soft glow behind the knob
  useEffect(() => {
    if (disabled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0,
          duration: 1400,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [disabled, glow]);

  // Text shimmer
  useEffect(() => {
    if (disabled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(textShimmer, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(textShimmer, {
          toValue: 0.4,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [disabled, textShimmer]);

  const reset = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      friction: 6,
      tension: 60,
    }).start();
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Capture before the bottom sheet's PanResponder sees the touch
        onStartShouldSetPanResponder: () => !disabled && !completedRef.current,
        onStartShouldSetPanResponderCapture: () => !disabled && !completedRef.current,
        onMoveShouldSetPanResponder: () => !disabled && !completedRef.current,
        onMoveShouldSetPanResponderCapture: () => !disabled && !completedRef.current,
        // Refuse to yield the gesture mid-drag — sheet can't steal it
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: () => {
          translateX.stopAnimation();
        },
        onPanResponderMove: (_, g) => {
          const next = Math.min(Math.max(0, g.dx), maxTravel);
          translateX.setValue(next);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx >= maxTravel * 0.85) {
            completedRef.current = true;
            Animated.timing(translateX, {
              toValue: maxTravel,
              duration: 180,
              useNativeDriver: true,
            }).start(() => {
              onComplete();
              setTimeout(() => {
                completedRef.current = false;
                translateX.setValue(0);
              }, 500);
            });
          } else {
            reset();
          }
        },
        onPanResponderTerminate: () => reset(),
      }),
    [disabled, maxTravel, onComplete, translateX]
  );

  const glowOpacity = glow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.42],
  });
  const glowScale = glow.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.35],
  });

  return (
    <View>
      <View
        onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
        style={{
          height: TRACK_H,
          borderRadius: TRACK_H / 2,
          backgroundColor: colors.primarySoft,
          borderWidth: 1,
          borderColor: colors.primaryMuted,
          justifyContent: 'center',
          paddingHorizontal: PAD,
          overflow: 'hidden',
        }}
      >
        {/* Center label with shimmer */}
        <View
          pointerEvents="none"
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Animated.View style={{ opacity: textShimmer }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Feather name="chevrons-right" size={16} color={colors.primary} />
              <Text
                variant="body"
                style={{
                  fontFamily: 'poppins-semibold',
                  color: colors.primary,
                }}
              >
                {label ?? t('home.swipe_to_find')}
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Draggable knob */}
        <Animated.View
          {...panResponder.panHandlers}
          style={{
            transform: [{ translateX }, { scale: pulse }],
            zIndex: 2,
          }}
        >
          <View style={{ width: KNOB, height: KNOB }}>
            {/* Glow halo */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -4,
                left: -4,
                width: KNOB + 8,
                height: KNOB + 8,
                borderRadius: (KNOB + 8) / 2,
                backgroundColor: colors.primary,
                opacity: glowOpacity,
                transform: [{ scale: glowScale }],
              }}
            />
            {/* Knob face */}
            <View
              style={{
                width: KNOB,
                height: KNOB,
                borderRadius: KNOB / 2,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                ...shadows.sm,
              }}
            >
              <Feather name="arrow-right" size={24} color={colors.textOnPrimary} />
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
};

export default SwipeToFind;

const styles = StyleSheet.create({});