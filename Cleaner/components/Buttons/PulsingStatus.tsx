// Cleaner/components/Buttons/PulsingStatus.tsx
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useTheme } from '@theme';

interface Props {
  online?: boolean;
  size?: number;
  /** Number of expanding rings. 2 is calm, 3 is busy/urgent. */
  rings?: number;
}

/**
 * Radar-style online indicator. A solid core dot with concentric rings that
 * expand and fade in a staggered loop. Cheap (native driver, no JS per frame),
 * stops cleanly when `online` flips to false.
 */
const PulsingStatus: React.FC<Props> = ({ online = false, size = 14, rings = 2 }) => {
  const { theme } = useTheme();
  const { colors } = theme;

  const coreColor = online ? colors.success : colors.textMuted;
  const ringColor = online ? colors.success : colors.textMuted;

  // Each ring has its own animated value so we can stagger them.
  const ringAnims = useRef(
    Array.from({ length: rings }, () => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (!online) {
      ringAnims.forEach(a => a.setValue(0));
      return;
    }

    const loops = ringAnims.map((anim, i) => {
      const delay = i * 600;
      const loop = Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 1600,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.delay(600 * (rings - 1)), // keep phase offset
        ]),
      );
      loop.start();
      return loop;
    });

    return () => {
      loops.forEach(l => l.stop());
      ringAnims.forEach(a => a.setValue(0));
    };
  }, [online, rings, ringAnims]);

  // The outer container is 3× the core so rings can fully expand without
  // clipping. The core sits in the middle.
  const box = size * 3;
  const coreOffset = (box - size) / 2;

  return (
    <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
      {/* Rings */}
      {ringAnims.map((anim, i) => {
        const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.6] });
        const opacity = anim.interpolate({
          inputRange: [0, 0.2, 1],
          outputRange: [0, 0.4, 0],
        });
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: 2,
              borderColor: ringColor,
              opacity,
              transform: [{ scale }],
            }}
          />
        );
      })}

      {/* Core dot */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: coreColor,
          // Slight glow when online
          ...(online
            ? {
                shadowColor: coreColor,
                shadowOpacity: 0.6,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 0 },
                elevation: 4,
              }
            : {}),
        }}
      />
    </View>
  );
};

export default PulsingStatus;

/**
 * Backwards-compatible alias — any existing `<Blink />` import keeps working.
 * You can delete this once all imports are migrated.
 */
export const Blink = PulsingStatus;