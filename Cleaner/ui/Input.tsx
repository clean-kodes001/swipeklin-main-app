// Cleaner/ui/Input.tsx
import React, { useState } from 'react';
import {
  Pressable,
  StyleProp,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { Text } from './Text';

interface Props extends TextInputProps {
  label?: string;
  error?: string | null;
  leftIcon?: keyof typeof Feather.glyphMap;
  secure?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  rightSlot?: React.ReactNode;
}

export const Input: React.FC<Props> = ({
  label,
  error,
  leftIcon,
  secure,
  containerStyle,
  rightSlot,
  onFocus,
  onBlur,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secure);

  const borderColor = error
    ? colors.danger
    : focused
    ? colors.primary
    : colors.border;

  return (
    <View style={[{ marginBottom: spacing.md }, containerStyle]}>
      {label ? (
        <Text
          variant="label"
          color="textSecondary"
          style={{ marginBottom: 6 }}
        >
          {label}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
        }}
      >
        {leftIcon ? (
          <Feather
            name={leftIcon}
            size={18}
            color={focused ? colors.primary : colors.textMuted}
            style={{ marginRight: spacing.sm }}
          />
        ) : null}
        <TextInput
          {...rest}
          secureTextEntry={hidden}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          placeholderTextColor={colors.textMuted}
          style={[
            {
              flex: 1,
              fontSize: 15,
              fontFamily: theme.fonts.regular,
              color: colors.textPrimary,
              paddingVertical: 0,
            },
            style,
          ]}
        />
        {secure ? (
          <Pressable onPress={() => setHidden(v => !v)} hitSlop={10}>
            <Feather
              name={hidden ? 'eye' : 'eye-off'}
              size={18}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
        {rightSlot ? <View style={{ marginLeft: spacing.sm }}>{rightSlot}</View> : null}
      </View>
      {error ? (
        <Text
          variant="caption"
          color="danger"
          style={{ marginTop: 4, marginLeft: 4 }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export default Input;