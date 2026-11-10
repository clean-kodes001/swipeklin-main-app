// src/components/Home/SwipeToFind.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '../../ui';

interface Props {
  label?: string;
  onComplete: () => void;
  disabled?: boolean;
  disabledHint?: string;
}

const TRACK_H = 64;
const KNOB = 56;
const PAD = 4;
const getMaxTravel = (trackW: number) => trackW - KNOB - PAD * 2;

/* Minimum gap between two successful completions. Protects against
 * double-release / rapid double-swipe even if the parent's guard is slow. */
const COMPLETE_COOLDOWN_MS = 800;

export const SwipeToFind: React.FC<Props> = ({
  label,
  onComplete,
  disabled,
  disabledHint,
}) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, shadows } = theme;

  const [trackW, setTrackW] = useState(0);
  const [fillW, setFillW] = useState(KNOB + PAD * 2);
  const [isDragging, setIsDragging] = useState(false);
  const maxTravel = useMemo(() => getMaxTravel(trackW), [trackW]);

  const translateX = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const textShimmer = useRef(new Animated.Value(0)).current;
  const completedRef = useRef(false);
  const lastCompletedAtRef = useRef(0);

  // If the parent re-enables the button, we can start a fresh swipe cycle.
  useEffect(() => {
    if (!disabled) {
      completedRef.current = false;
    }
  }, [disabled]);

  const animationsActive = !isDragging && !disabled;

  useEffect(() => {
    if (!animationsActive) {
      pulse.stopAnimation();
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animationsActive, pulse]);

  useEffect(() => {
    if (!animationsActive) {
      glow.stopAnimation();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animationsActive, glow]);

  useEffect(() => {
    if (!animationsActive) {
      textShimmer.stopAnimation();
      textShimmer.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(textShimmer, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(textShimmer, { toValue: 0.4, duration: 1100, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animationsActive, textShimmer]);

  useEffect(() => {
    const id = translateX.addListener(({ value }) => {
      const w = Math.min(trackW, Math.max(KNOB + PAD * 2, value + KNOB + PAD));
      setFillW(w);
    });
    return () => translateX.removeListener(id);
  }, [translateX, trackW]);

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
        onStartShouldSetPanResponder: () => !disabled && !completedRef.current,
        onStartShouldSetPanResponderCapture: () => !disabled && !completedRef.current,
        onMoveShouldSetPanResponder: () => !disabled && !completedRef.current,
        onMoveShouldSetPanResponderCapture: () => !disabled && !completedRef.current,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: () => {
          translateX.stopAnimation();
          setIsDragging(true);
        },
        onPanResponderMove: (_, g) => {
          const next = Math.min(Math.max(0, g.dx), maxTravel);
          translateX.setValue(next);
        },
        onPanResponderRelease: (_, g) => {
          setIsDragging(false);
          if (g.dx >= maxTravel * 0.85) {
            // Cooldown guard — prevents rapid double-trigger.
            const now = Date.now();
            if (now - lastCompletedAtRef.current < COMPLETE_COOLDOWN_MS) {
              reset();
              return;
            }
            lastCompletedAtRef.current = now;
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
        onPanResponderTerminate: () => {
          setIsDragging(false);
          reset();
        },
      }),
    [disabled, maxTravel, onComplete, translateX]
  );

  const glowOpacity = glow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.28, 0.55],
  });
  const glowScale = glow.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.35],
  });

  const progress = maxTravel > 0 ? Math.min(1, (fillW - KNOB - PAD * 2) / maxTravel) : 0;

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
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: PAD,
            top: PAD,
            bottom: PAD,
            width: fillW,
            borderTopRightRadius: KNOB / 2,
            borderBottomRightRadius: KNOB / 2,
            borderTopLeftRadius: (TRACK_H - PAD * 2) / 2,
            borderBottomLeftRadius: (TRACK_H - PAD * 2) / 2,
            backgroundColor: colors.primary,
            opacity: progress === 0 ? 0 : glowOpacity,
          }}
        />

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
                style={{ fontFamily: 'poppins-semibold', color: colors.primary }}
              >
                {label ?? t('home.swipe_to_find')}
              </Text>
            </View>
          </Animated.View>
        </View>

        <Animated.View
          {...panResponder.panHandlers}
          style={{
            transform: [{ translateX }, { scale: pulse }],
            zIndex: 2,
          }}
        >
          <View style={{ width: KNOB, height: KNOB }}>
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

      {disabled && disabledHint ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            marginTop: 10,
            paddingHorizontal: 8,
          }}
        >
          <Feather name="info" size={12} color={colors.textMuted} />
          <Text
            variant="caption"
            color="textMuted"
            style={{ fontSize: 12, textAlign: 'center' }}
          >
            {disabledHint}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

export default SwipeToFind;

const styles = StyleSheet.create({});