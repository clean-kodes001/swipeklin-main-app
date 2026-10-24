// src/components/Home/CleaningTypeSelector.tsx
import React, { useEffect, useRef } from 'react';
import { View, TouchableOpacity, Animated, Easing } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Text } from '../../ui';
import type { CleanType } from '../../domain/models/clean';

interface Props {
  options: CleanType[];
  selectedId?: number;
  onSelect: (c: CleanType) => void;
}

// ── Individual card with entrance + check animations ─────
const Card: React.FC<{
  opt: CleanType;
  isSelected: boolean;
  index: number;
  onPress: () => void;
}> = ({ opt, isSelected, index, onPress }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  // Entrance
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  // Selection check scale
  const checkScale = useRef(new Animated.Value(0)).current;

  // Border highlight (animated between colors)
  const selectedAnim = useRef(new Animated.Value(isSelected ? 1 : 0)).current;

  // Mount animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 360,
        delay: index * 70,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        delay: index * 70,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, opacity, translateY]);

  // When selection changes: animate check + accent
  useEffect(() => {
    Animated.spring(selectedAnim, {
      toValue: isSelected ? 1 : 0,
      useNativeDriver: false,
      bounciness: 6,
      speed: 18,
    }).start();

    if (isSelected) {
      checkScale.setValue(0);
      Animated.spring(checkScale, {
        toValue: 1,
        useNativeDriver: true,
        bounciness: 10,
        speed: 20,
      }).start();
    } else {
      checkScale.setValue(0);
    }
  }, [isSelected, selectedAnim, checkScale]);

  // Interpolations
  const borderColor = selectedAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.border, colors.primary],
  });
  const backgroundColor = selectedAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.surface, colors.primarySoft ?? `${colors.primary}0F`],
  });

  return (
    <View
      style={{
        width: '50%',
        paddingHorizontal: spacing.xs,
        marginBottom: spacing.sm,
      }}
    >
      <Animated.View
        style={{
          opacity,
          transform: [{ translateY }],
        }}
      >
        <Animated.View
          style={{
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderColor,
            backgroundColor,
          }}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onPress}
            style={{
              padding: spacing.md,
              minHeight: 92,
              justifyContent: 'space-between',
            }}
          >
            {/* ── Top: radio + animated check ─────────────── */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  borderWidth: 2,
                  borderColor: isSelected
                    ? colors.primary
                    : colors.borderStrong,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isSelected && (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.primary,
                    }}
                  />
                )}
              </View>

              {isSelected && (
                <Animated.View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: [{ scale: checkScale }],
                  }}
                >
                  <Feather name="check" size={13} color="#FFFFFF" />
                </Animated.View>
              )}
            </View>

            {/* ── Title only ──────────────────────────────── */}
            <Text
              variant="body"
              style={{
                marginTop: spacing.sm,
                fontFamily: 'poppins-semibold',
                color: isSelected ? colors.primary : colors.textPrimary,
              }}
              numberOfLines={2}
            >
              {opt.name}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

// ── Main selector ─────────────────────────────────────────
const CleaningTypeSelector: React.FC<Props> = ({
  options,
  selectedId,
  onSelect,
}) => {
  const { spacing } = useTheme().theme;

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -spacing.xs,
      }}
    >
      {options.map((opt, i) => (
        <Card
          key={opt.id}
          opt={opt}
          isSelected={opt.id === selectedId}
          index={i}
          onPress={() => onSelect(opt)}
        />
      ))}
    </View>
  );
};

export default CleaningTypeSelector;