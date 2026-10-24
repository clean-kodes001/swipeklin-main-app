// src/ui/Badge.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export interface BadgeProps {
  count: number;
  max?: number;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({ count, max = 99, style }) => {
  const { theme } = useTheme();
  const { colors, radius } = theme;
  const shown = count > max ? `${max}+` : String(count);
  return (
    <View
      style={[
        {
          minWidth: 18,
          height: 18,
          paddingHorizontal: 5,
          borderRadius: radius.pill,
          backgroundColor: colors.danger,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text variant="caption" style={{ color: colors.textOnPrimary, fontSize: 10, lineHeight: 12 }}>
        {shown}
      </Text>
    </View>
  );
};

export default Badge;