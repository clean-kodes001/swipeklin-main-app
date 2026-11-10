// Cleaner/ui/BottomSheet.tsx
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@theme';

const { height: SCREEN_H } = Dimensions.get('window');

export interface BottomSheetHandle {
  snapToIndex: (index: number) => void;
  close: () => void;
  getIndex: () => number;
}

interface Props {
  snapPoints: (string | number)[];
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** If true, tapping backdrop is handled by the caller (e.g. a Modal wrapper) */
  enableBackdrop?: boolean;
  onBackdropPress?: () => void;
}

const parseHeight = (s: string | number, insetsBottom: number): number => {
  if (typeof s === 'number') return s;
  if (typeof s === 'string' && s.endsWith('%')) {
    return (parseFloat(s) / 100) * SCREEN_H;
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n + insetsBottom;
};

export const BottomSheet = forwardRef<BottomSheetHandle, Props>(
  (
    {
      snapPoints,
      initialIndex = 0,
      onIndexChange,
      children,
      style,
      enableBackdrop,
      onBackdropPress,
    },
    ref,
  ) => {
    const { theme } = useTheme();
    const insets = useSafeAreaInsets();

    const heights = useMemo(
      () => snapPoints.map(s => parseHeight(s, insets.bottom)),
      [snapPoints, insets.bottom],
    );
    const minH = Math.min(...heights);
    const maxH = Math.max(...heights);
    const highestIndex = heights.length - 1;

    const initialY = SCREEN_H - heights[Math.min(initialIndex, highestIndex)];
    const translateY = useRef(new Animated.Value(initialY)).current;
    const currentIndex = useRef(Math.min(initialIndex, highestIndex));
    const gestureStartY = useRef(initialY);
    const backdropOpacity = useRef(new Animated.Value(initialIndex > 0 ? 1 : 0)).current;

    // Re-snap if snapPoints change at runtime
    const lastHeightsRef = useRef(heights);
    useEffect(() => {
      const changed =
        lastHeightsRef.current.length !== heights.length ||
        lastHeightsRef.current.some((h, i) => Math.abs(h - heights[i]) > 4);
      if (changed) {
        lastHeightsRef.current = heights;
        const clamped = Math.min(currentIndex.current, highestIndex);
        Animated.spring(translateY, {
          toValue: SCREEN_H - heights[clamped],
          useNativeDriver: true,
          bounciness: 2,
          speed: 18,
        }).start();
      }
    }, [heights, highestIndex, translateY]);

    const snapTo = useCallback(
      (index: number) => {
        const clamped = Math.max(0, Math.min(index, highestIndex));
        Animated.spring(translateY, {
          toValue: SCREEN_H - heights[clamped],
          useNativeDriver: true,
          bounciness: 2,
          speed: 18,
        }).start();
        Animated.timing(backdropOpacity, {
          toValue: clamped > 0 ? 1 : 0,
          duration: 180,
          useNativeDriver: true,
        }).start();
        currentIndex.current = clamped;
        onIndexChange?.(clamped);
      },
      [heights, highestIndex, onIndexChange, translateY, backdropOpacity],
    );

    useImperativeHandle(
      ref,
      () => ({
        snapToIndex: snapTo,
        close: () => snapTo(0),
        getIndex: () => currentIndex.current,
      }),
      [snapTo],
    );

    const panResponder = useMemo(
      () =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => false,
          onMoveShouldSetPanResponder: (_, g) =>
            Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
          onPanResponderGrant: () => {
            translateY.stopAnimation(v => {
              gestureStartY.current = v;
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
            else if (g.vy < -0.5) nearest = Math.min(highestIndex, nearest + 1);
            snapTo(nearest);
          },
        }),
      [heights, maxH, minH, highestIndex, snapTo, translateY],
    );

    return (
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {enableBackdrop ? (
          <Animated.View
            pointerEvents="auto"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: theme.colors.backdrop,
                opacity: backdropOpacity,
              },
            ]}
          >
            <View
              style={{ flex: 1 }}
              onStartShouldSetResponder={() => true}
              onResponderRelease={onBackdropPress}
            />
          </Animated.View>
        ) : null}

        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.sheet,
            {
              height: maxH,
              backgroundColor: theme.colors.surface,
              borderTopLeftRadius: theme.radius.xl,
              borderTopRightRadius: theme.radius.xl,
              transform: [{ translateY }],
              ...theme.shadows.sheet,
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
            }}
          >
            <View
              style={{
                width: 44,
                height: 5,
                borderRadius: 2.5,
                backgroundColor: theme.colors.borderStrong,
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
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: 999,
  },
});