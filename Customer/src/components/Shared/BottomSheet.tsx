// src/components/Shared/BottomSheet.tsx
import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme';

const { height: SCREEN_H } = Dimensions.get('window');

export interface BottomSheetHandle {
  snapToIndex: (index: number) => void;
  close: () => void;
  getIndex: () => number;
  setScrollAtTop: (atTop: boolean) => void;
  isAtMax: () => boolean;
}

interface Props {
  snapPoints: (string | number)[];
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  children: React.ReactNode;
  style?: ViewStyle;
}

// ✅ Accepts both numbers and strings
const parsePercent = (s: string | number) => {
  if (typeof s === 'number') return s;
  if (typeof s === 'string' && s.endsWith('%')) {
    return (parseFloat(s) / 100) * SCREEN_H;
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

export const BottomSheet = forwardRef<BottomSheetHandle, Props>(
  ({ snapPoints, initialIndex = 0, onIndexChange, children, style }, ref) => {
    const { theme } = useTheme();
    const { colors, radius, shadows } = theme;

    const heights = useMemo(
      () => snapPoints.map(parsePercent),
      [snapPoints],
    );
    const minH = Math.min(...heights);
    const maxH = Math.max(...heights);
    const highestIndex = heights.length - 1;

    const translateY = useRef(
      new Animated.Value(SCREEN_H - heights[initialIndex]),
    ).current;
    const currentIndex = useRef(initialIndex);
    const gestureStartY = useRef(0);
    const scrollAtTop = useRef(true);

    // Re-snap when snapPoints change (measured content → new height)
    const lastHeightsRef = useRef(heights);
    if (
      lastHeightsRef.current.length !== heights.length ||
      lastHeightsRef.current.some((h, i) => Math.abs(h - heights[i]) > 4)
    ) {
      lastHeightsRef.current = heights;
      const clampedIndex = Math.min(currentIndex.current, heights.length - 1);
      const y = SCREEN_H - heights[clampedIndex];
      Animated.spring(translateY, {
        toValue: y,
        useNativeDriver: true,
        bounciness: 2,
        speed: 18,
      }).start();
      currentIndex.current = clampedIndex;
    }

    const snapTo = useCallback(
      (index: number) => {
        const clamped = Math.max(0, Math.min(index, heights.length - 1));
        const y = SCREEN_H - heights[clamped];
        Animated.spring(translateY, {
          toValue: y,
          useNativeDriver: true,
          bounciness: 2,
          speed: 18,
        }).start();
        currentIndex.current = clamped;
        onIndexChange?.(clamped);
      },
      [heights, onIndexChange, translateY],
    );

    useImperativeHandle(
      ref,
      () => ({
        snapToIndex: snapTo,
        close: () => snapTo(0),
        getIndex: () => currentIndex.current,
        setScrollAtTop: (atTop: boolean) => {
          scrollAtTop.current = atTop;
        },
        isAtMax: () => currentIndex.current === highestIndex,
      }),
      [snapTo, highestIndex],
    );

    const panResponder = useMemo(
      () =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => false,
          onStartShouldSetPanResponderCapture: () => false,
          onMoveShouldSetPanResponder: (_, g) => {
            const isVertical = Math.abs(g.dy) > Math.abs(g.dx) * 1.2;
            if (!isVertical) return false;
            const atMax = currentIndex.current === highestIndex;
            const isDown = g.dy > 8;
            const isUp = g.dy < -8;
            if (atMax && !scrollAtTop.current) return false;
            if (isDown && scrollAtTop.current) return true;
            if (isUp) return true;
            return false;
          },
          onMoveShouldSetPanResponderCapture: (_, g) => {
            const isVertical = Math.abs(g.dy) > Math.abs(g.dx) * 1.2;
            if (!isVertical) return false;
            const atMax = currentIndex.current === highestIndex;
            const isDown = g.dy > 8;
            const isUp = g.dy < -8;
            if (atMax && !scrollAtTop.current) return false;
            if (isDown && scrollAtTop.current) return true;
            if (isUp) return true;
            return false;
          },
          onPanResponderTerminationRequest: () => false,
          onPanResponderGrant: () => {
            translateY.stopAnimation((val) => {
              gestureStartY.current = val;
            });
          },
          onPanResponderMove: (_, g) => {
            const next = gestureStartY.current + g.dy;
            const minY = SCREEN_H - maxH;
            const maxY = SCREEN_H - minH;
            translateY.setValue(Math.min(Math.max(next, minY), maxY));
          },
          onPanResponderRelease: (_, g) => {
            const currentH = SCREEN_H - (gestureStartY.current + g.dy);
            let nearest = 0;
            let bestDist = Infinity;
            heights.forEach((h, i) => {
              const d = Math.abs(h - currentH);
              if (d < bestDist) {
                bestDist = d;
                nearest = i;
              }
            });
            if (g.vy > 0.5) nearest = Math.max(0, nearest - 1);
            else if (g.vy < -0.5)
              nearest = Math.min(heights.length - 1, nearest + 1);
            snapTo(nearest);
          },
        }),
      [heights, maxH, minH, snapTo, translateY, highestIndex],
    );

    return (
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.sheet,
            {
              height: maxH,
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              transform: [{ translateY }],
              ...shadows.sheet,
            },
            style,
          ]}
        >
          <View
            style={{
              height: 32,
              width: '100%',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
            }}
          >
            <View
              style={{
                width: 44,
                height: 5,
                borderRadius: 2.5,
                backgroundColor: colors.borderStrong,
              }}
            />
          </View>

          <View style={{ flex: 1 }}>{children}</View>
        </Animated.View>
      </View>
    );
  },
);

BottomSheet.displayName = 'BottomSheet';
export default BottomSheet;

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    zIndex:999,
  },
});