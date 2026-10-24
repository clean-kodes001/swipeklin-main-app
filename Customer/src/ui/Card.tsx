// src/ui/Card.tsx
import React from 'react';
import { View, ViewProps, ViewStyle } from 'react-native';
import { useTheme } from '../theme';

export interface CardProps extends ViewProps {
  padded?: boolean;
  elevation?: 'none' | 'xs' | 'sm' | 'md' | 'lg';
  bordered?: boolean;
  style?: ViewStyle | ViewStyle[];
}

export const Card: React.FC<CardProps> = ({
  padded = true,
  elevation = 'sm',
  bordered = true,
  style,
  children,
  ...rest
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing, shadows } = theme;
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: padded ? spacing.lg : 0,
          borderWidth: bordered ? 1 : 0,
          borderColor: colors.border,
        },
        elevation !== 'none' ? shadows[elevation] : null,
        style as any,
      ]}
    >
      {children}
    </View>
  );
};

export default Card;