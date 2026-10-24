// src/ui/Input.tsx
import React, { forwardRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Text } from './Text';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helper?: string;
  leftIcon?: keyof typeof Feather.glyphMap;
  rightIcon?: keyof typeof Feather.glyphMap;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
}

export const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      error,
      helper,
      leftIcon,
      rightIcon,
      onRightIconPress,
      secureTextEntry,
      containerStyle,
      ...rest
    },
    ref
  ) => {
    const { theme } = useTheme();
    const { colors, spacing, radius } = theme;
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);

    const isSecure = secureTextEntry;
    const showRightIcon = rightIcon || isSecure;
    const activeRight = isSecure
      ? hidden
        ? 'eye-off'
        : 'eye'
      : rightIcon;

    const borderColor = error
      ? colors.danger
      : focused
      ? colors.primary
      : colors.border;

    return (
      <View style={[{ width: '100%' }, containerStyle]}>
        {label && (
          <Text variant="label" color="textSecondary" style={{ marginBottom: 16,fontSize:14,fontFamily:'poppins-semibold' }}>
            {label}
          </Text>
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 52,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
          }}
        >
          {leftIcon && (
            <Feather
              name={leftIcon}
              size={18}
              color={focused ? colors.primary : colors.textMuted}
              style={{ marginRight: spacing.sm }}
            />
          )}
          <TextInput
            ref={ref}
            {...rest}
            secureTextEntry={isSecure ? hidden : false}
            onFocus={(e) => {
              setFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              rest.onBlur?.(e);
            }}
            placeholderTextColor={colors.textMuted}
            style={{
              flex: 1,
              color: colors.textPrimary,
              fontFamily: 'poppins',
              fontSize: 16,
              paddingVertical: 0,
            }}
          />
          {showRightIcon && (
            <TouchableOpacity
              hitSlop={8}
              onPress={() => {
                if (isSecure) setHidden((v) => !v);
                onRightIconPress?.();
              }}
              style={{ marginLeft: spacing.sm }}
            >
              <Feather name={activeRight as any} size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        {(error || helper) && (
          <Text
            variant="caption"
            color={error ? 'danger' : 'textMuted'}
            style={{ marginTop: spacing.xs }}
          >
            {error || helper}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';
export default Input;