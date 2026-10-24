// src/ui/Chip.tsx
import React from 'react';
import { Pressable, ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export const Chip: React.FC<ChipProps> = ({ label, selected, onPress, style }) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <Pressable
      onPress={onPress}
      style={[
        {
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 2,
          borderRadius: radius.pill,
          backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted,
          borderWidth: 1,
          borderColor: selected ? colors.primary : colors.border,
        },
        style,
      ]}
    >
      <Text variant="label" color={selected ? 'primary' : 'textSecondary'}>
        {label}
      </Text>
    </Pressable>
  );
};

export default Chip;