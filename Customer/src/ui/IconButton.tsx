// src/ui/IconButton.tsx
import React from 'react';
import { Pressable, PressableProps, StyleSheet } from 'react-native';
import { useTheme } from '../theme';

export interface IconButtonProps extends Omit<PressableProps, 'style'> {
  icon: React.ReactNode;
  size?: number;
  variant?: 'plain' | 'surface' | 'primary';
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  size = 40,
  variant = 'plain',
  disabled,
  ...rest
}) => {
  const { theme } = useTheme();
  const { colors, radius } = theme;

  const bg =
    variant === 'surface'
      ? colors.surfaceMuted
      : variant === 'primary'
      ? colors.primary
      : 'transparent';

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: radius.pill,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon}
    </Pressable>
  );
};

export default IconButton;