// src/ui/Button.tsx
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = true,
  leftIcon,
  rightIcon,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const isDisabled = disabled || loading;

  const heights: Record<ButtonSize, number> = { sm: 40, md: 48, lg: 56 };
  const paddings: Record<ButtonSize, number> = {
    sm: spacing.lg,
    md: spacing.xl,
    lg: spacing.xxl,
  };

  const bg: Record<ButtonVariant, string> = {
    primary: colors.primary,
    outline: 'transparent',
    ghost: 'transparent',
    danger: colors.danger,
  };
  const fg: Record<ButtonVariant, string> = {
    primary: colors.textOnPrimary,
    outline: colors.primary,
    ghost: colors.primary,
    danger: colors.textOnPrimary,
  };
  const border: Record<ButtonVariant, string> = {
    primary: 'transparent',
    outline: colors.primary,
    ghost: 'transparent',
    danger: 'transparent',
  };

  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          height: heights[size],
          paddingHorizontal: paddings[size],
          borderRadius: radius.md,
          backgroundColor: isDisabled ? colors.disabled : bg[variant],
          borderWidth: variant === 'outline' ? 0.5 : 0,
          borderColor: border[variant],
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: pressed && !isDisabled ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg[variant]} />
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 1, // Allows the whole group to shrink if the screen is too narrow
          }}
        >
          {leftIcon && <View style={{ marginRight: spacing.sm }}>{leftIcon}</View>}
          
          <Text
            variant="button"
            numberOfLines={1} // Prevents the text from wrapping into two lines
            style={{
              color: isDisabled ? colors.disabledText : fg[variant],
              flexShrink: 1, // Allows the text itself to shrink if there are icons
              textAlign: 'center',
            }}
          >
            {label}
          </Text>
          
          {rightIcon && <View style={{ marginLeft: spacing.sm }}>{rightIcon}</View>}
        </View>
      )}
    </Pressable>
  );
};

export default Button;