// src/ui/pickers/NumberStepper.tsx
import React from 'react';
import { Pressable, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { Text } from '../Text';

export interface NumberStepperProps {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  style?: ViewStyle;
}

export const NumberStepper: React.FC<NumberStepperProps> = ({
  label,
  value,
  min = 0,
  max = 99,
  step = 1,
  onChange,
  disabled,
  style,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));

  const btnStyle = (active: boolean): ViewStyle => ({
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
    opacity: disabled ? 0.5 : 1,
  });

  return (
    <View style={style}>
      {label && (
        <Text variant="label" color="textSecondary" style={{ marginBottom: spacing.xs }}>
          {label}
        </Text>
      )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 52,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.sm,
        }}
      >
        <Pressable
          onPress={dec}
          disabled={disabled || value <= min}
          style={btnStyle(value > min)}
        >
          <Feather name="minus" size={16} color={colors.primary} />
        </Pressable>
        <Text variant="title">{value}</Text>
        <Pressable
          onPress={inc}
          disabled={disabled || value >= max}
          style={btnStyle(value < max)}
        >
          <Feather name="plus" size={16} color={colors.primary} />
        </Pressable>
      </View>
    </View>
  );
};

export default NumberStepper;