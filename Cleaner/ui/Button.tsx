// Cleaner/ui/Button.tsx
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@theme';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Kept for back-compat with old Button API */
  text?: string;
  pressed?: () => void;
}

export const Button: React.FC<Props> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  fullWidth,
  leftIcon,
  rightIcon,
  style,
  text,
  pressed,
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const heights: Record<Size, number> = { sm: 40, md: 48, lg: 54 };
  const paddings: Record<Size, number> = { sm: 14, md: 18, lg: 22 };
  const textVariants: Record<Size, 'bodySmall' | 'body' | 'h3'> = {
    sm: 'bodySmall',
    md: 'body',
    lg: 'h3',
  };

  const bg =
    variant === 'primary' ? colors.primary :
    variant === 'danger' ? colors.danger :
    variant === 'secondary' ? colors.surfaceMuted :
    'transparent';

  const borderColor =
    variant === 'outline' ? colors.borderStrong :
    variant === 'ghost' || variant === 'secondary' ? 'transparent' :
    bg;

  const textColor: any =
    variant === 'primary' || variant === 'danger' ? 'textInverse' :
    variant === 'secondary' ? 'textPrimary' :
    variant === 'outline' ? 'textPrimary' :
    'primary';

  const isDisabled = disabled || loading;
  const finalLabel = label ?? text ?? '';
  const finalOnPress = onPress ?? pressed;

  return (
    <Pressable
      onPress={isDisabled ? undefined : finalOnPress}
      disabled={isDisabled}
      style={({ pressed: p }) => [
        {
          height: heights[size],
          borderRadius: radius.md,
          paddingHorizontal: paddings[size],
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor,
          opacity: isDisabled ? 0.5 : p ? 0.85 : 1,
          gap: spacing.sm,
        },
        fullWidth && { alignSelf: 'stretch' },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={
            variant === 'primary' || variant === 'danger'
              ? colors.textInverse
              : colors.primary
          }
        />
      ) : (
        <>
          {leftIcon ? <View>{leftIcon}</View> : null}
          <Text variant={textVariants[size]} color={textColor} weight="semibold">
            {finalLabel}
          </Text>
          {rightIcon ? <View>{rightIcon}</View> : null}
        </>
      )}
    </Pressable>
  );
};

export default Button;