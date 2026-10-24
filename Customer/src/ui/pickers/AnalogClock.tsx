// src/ui/pickers/AnalogClock.tsx
import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  View,
  Text as RNText,
  StyleSheet,
  PanResponder,
  GestureResponderEvent,
  Animated,
  Pressable,
} from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTheme } from '../../theme';
import { Text } from '../Text';

interface AnalogClockProps {
  size?: number;
  hour: number; // 1–12
  minute: number; // 0–59
  ampm: 'AM' | 'PM';
  showDigital?: boolean;
  onChangeHour: (h: number) => void;
  onChangeMinute: (m: number) => void;
  onChangeAmpm: (v: 'AM' | 'PM') => void;
}

export const AnalogClock: React.FC<AnalogClockProps> = ({
  size = 260,
  hour,
  minute,
  ampm,
  showDigital = true,
  onChangeHour,
  onChangeMinute,
  onChangeAmpm,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const [activeHand, setActiveHand] = useState<'hour' | 'minute'>('hour');

  const center = size / 2;
  const clockRadius = size / 2 - 10;
  const numberRadius = clockRadius - 26;
  const handLength = clockRadius * 0.72;

  // --- Polar helpers -----------------------------------------------------
  const polarToXY = (angleDeg: number, r: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: center + r * Math.cos(rad), y: center + r * Math.sin(rad) };
  };

  const pointToAngle = (px: number, py: number) => {
    const dx = px - center;
    const dy = py - center;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    return deg;
  };

  // --- Layout offset ------------------------------------------------------
  const containerRef = useRef<View>(null);
  const layoutRef = useRef({ x: 0, y: 0, w: size, h: size });

  const measure = () => {
    containerRef.current?.measureInWindow((mx, my, w, h) => {
      layoutRef.current = { x: mx, y: my, w, h };
    });
  };

  useEffect(() => {
    const t = setTimeout(measure, 80);
    return () => clearTimeout(t);
  }, [size]);

  // --- Animated thumbs ----------------------------------------------------
  const hourAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const minuteAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (isDraggingRef.current) return;
    const h = polarToXY((hour % 12) * 30, handLength * 0.62);
    const m = polarToXY(minute * 6, handLength);
    Animated.spring(hourAnim, {
      toValue: { x: h.x, y: h.y },
      useNativeDriver: false,
      friction: 7,
    }).start();
    Animated.spring(minuteAnim, {
      toValue: { x: m.x, y: m.y },
      useNativeDriver: false,
      friction: 7,
    }).start();
  }, [hour, minute, handLength]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: false }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // --- Update from touch --------------------------------------------------
  const updateFromTouch = (pageX: number, pageY: number, grabHand: 'hour' | 'minute') => {
    const localX = pageX - layoutRef.current.x;
    const localY = pageY - layoutRef.current.y;
    const angle = pointToAngle(localX, localY);

    if (grabHand === 'hour') {
      let h = Math.round(angle / 30) % 12;
      if (h === 0) h = 12;
      onChangeHour(h);
      const r = Math.hypot(localX - center, localY - center);
      const clampedR = Math.min(r, handLength * 0.62);
      const pt = polarToXY(angle, clampedR);
      hourAnim.setValue({ x: pt.x, y: pt.y });
    } else {
      const m = Math.round(angle / 6) % 60;
      onChangeMinute(m);
      const r = Math.hypot(localX - center, localY - center);
      const clampedR = Math.min(r, handLength);
      const pt = polarToXY(angle, clampedR);
      minuteAnim.setValue({ x: pt.x, y: pt.y });
    }
  };

  const pickGrabHand = (pageX: number, pageY: number): 'hour' | 'minute' => {
    const localX = pageX - layoutRef.current.x;
    const localY = pageY - layoutRef.current.y;
    const hourTip = polarToXY((hour % 12) * 30, handLength * 0.62);
    const minuteTip = polarToXY(minute * 6, handLength);
    const dHour = Math.hypot(localX - hourTip.x, localY - hourTip.y);
    const dMinute = Math.hypot(localX - minuteTip.x, localY - minuteTip.y);
    return dHour < dMinute ? 'hour' : 'minute';
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e: GestureResponderEvent) => {
          isDraggingRef.current = true;
          const { pageX, pageY } = e.nativeEvent;
          const grab = pickGrabHand(pageX, pageY);
          setActiveHand(grab);
          updateFromTouch(pageX, pageY, grab);
        },
        onPanResponderMove: (e: GestureResponderEvent) => {
          const { pageX, pageY } = e.nativeEvent;
          updateFromTouch(pageX, pageY, activeHand);
        },
        onPanResponderRelease: () => {
          isDraggingRef.current = false;
          if (activeHand === 'hour') {
            const h = polarToXY((hour % 12) * 30, handLength * 0.62);
            Animated.spring(hourAnim, {
              toValue: { x: h.x, y: h.y },
              useNativeDriver: false,
              friction: 7,
            }).start();
          } else {
            const m = polarToXY(minute * 6, handLength);
            Animated.spring(minuteAnim, {
              toValue: { x: m.x, y: m.y },
              useNativeDriver: false,
              friction: 7,
            }).start();
          }
        },
      }),
    [activeHand, hour, minute]
  );

  const hourPoint = polarToXY((hour % 12) * 30, handLength * 0.62);
  const minutePoint = polarToXY(minute * 6, handLength);

  const hourThumbTransform = {
    transform: [
      { translateX: Animated.subtract(hourAnim.x, 16) },
      { translateY: Animated.subtract(hourAnim.y, 16) },
      { scale: activeHand === 'hour' ? pulseAnim : 1 },
    ],
  };

  const minuteThumbTransform = {
    transform: [
      { translateX: Animated.subtract(minuteAnim.x, 14) },
      { translateY: Animated.subtract(minuteAnim.y, 14) },
      { scale: activeHand === 'minute' ? pulseAnim : 1 },
    ],
  };

  const activeColor = colors.primary;
  const idleColor = colors.textSecondary;

  return (
    <View style={{ alignItems: 'center' }}>
      {showDigital && (
        <View style={styles.digitalRow}>
          <Pressable
            onPress={() => setActiveHand('hour')}
            style={[
              styles.digitalBox,
              {
                backgroundColor:
                  activeHand === 'hour' ? colors.primarySoft : colors.surfaceMuted,
                borderColor: activeHand === 'hour' ? colors.primary : 'transparent',
              },
            ]}
          >
            <Text variant="h2" color={activeHand === 'hour' ? 'primary' : 'textPrimary'}>
              {String(hour).padStart(2, '0')}
            </Text>
          </Pressable>

          <Text variant="h2" style={{ marginHorizontal: 2 }}>
            :
          </Text>

          <Pressable
            onPress={() => setActiveHand('minute')}
            style={[
              styles.digitalBox,
              {
                backgroundColor:
                  activeHand === 'minute' ? colors.primarySoft : colors.surfaceMuted,
                borderColor: activeHand === 'minute' ? colors.primary : 'transparent',
              },
            ]}
          >
            <Text variant="h2" color={activeHand === 'minute' ? 'primary' : 'textPrimary'}>
              {String(minute).padStart(2, '0')}
            </Text>
          </Pressable>

          <View
            style={[
              styles.ampmBox,
              { backgroundColor: colors.surfaceMuted, borderRadius: radius.md },
            ]}
          >
            {(['AM', 'PM'] as const).map((v) => {
              const active = ampm === v;
              return (
                <Pressable
                  key={v}
                  onPress={() => onChangeAmpm(v)}
                  style={[
                    styles.ampmBtn,
                    {
                      backgroundColor: active ? colors.primary : 'transparent',
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  <Text
                    variant="caption"
                    color={active ? 'textOnPrimary' : 'textSecondary'}
                  >
                    {v}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <View
        ref={containerRef}
        onLayout={measure}
        style={{ width: size, height: size, marginVertical: spacing.md }}
        {...panResponder.panHandlers}
      >
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle cx={center} cy={center} r={clockRadius} fill={colors.surfaceMuted} />

          {Array.from({ length: 12 }).map((_, i) => {
            const outer = polarToXY(i * 30, clockRadius);
            const inner = polarToXY(i * 30, clockRadius - 8);
            return (
              <Line
                key={i}
                x1={outer.x}
                y1={outer.y}
                x2={inner.x}
                y2={inner.y}
                stroke={colors.border}
                strokeWidth={2}
              />
            );
          })}

          <Line
            x1={center}
            y1={center}
            x2={hourPoint.x}
            y2={hourPoint.y}
            stroke={activeHand === 'hour' ? activeColor : idleColor}
            strokeWidth={activeHand === 'hour' ? 6 : 5}
            strokeLinecap="round"
          />
          <Line
            x1={center}
            y1={center}
            x2={minutePoint.x}
            y2={minutePoint.y}
            stroke={activeHand === 'minute' ? activeColor : idleColor}
            strokeWidth={activeHand === 'minute' ? 4 : 3}
            strokeLinecap="round"
          />
          <Circle cx={center} cy={center} r={6} fill={idleColor} />
        </Svg>

        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {Array.from({ length: 12 }).map((_, i) => {
            const label = i === 0 ? 12 : i;
            const { x, y } = polarToXY(i * 30, numberRadius);
            const isActiveHour =
              activeHand === 'hour' && label === (hour % 12 === 0 ? 12 : hour % 12);
            const isActiveMinute =
              activeHand === 'minute' &&
              (Math.round(minute / 5) * 5) % 60 === (label * 5) % 60;
            return (
              <RNText
                key={label}
                style={[
                  styles.clockNum,
                  {
                    left: x - 10,
                    top: y - 10,
                    color:
                      isActiveHour || isActiveMinute
                        ? colors.primary
                        : colors.textPrimary,
                  },
                ]}
              >
                {label}
              </RNText>
            );
          })}
        </View>

        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor:
                activeHand === 'hour' ? colors.primary : colors.textSecondary,
              borderColor: colors.surface,
            },
            hourThumbTransform,
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor:
                activeHand === 'minute' ? colors.primary : colors.textSecondary,
              borderColor: colors.surface,
            },
            minuteThumbTransform,
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  digitalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  digitalBox: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    minWidth: 64,
    alignItems: 'center',
    borderWidth: 2,
  },
  ampmBox: {
    padding: 4,
    marginLeft: 6,
  },
  ampmBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clockNum: {
    position: 'absolute',
    fontFamily: 'poppins-semibold',
    fontSize: 14,
  },
  thumb: {
    position: 'absolute',
    borderWidth: 3,
  },
});

export default AnalogClock;