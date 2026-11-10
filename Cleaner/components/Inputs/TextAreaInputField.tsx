// Cleaner/components/Inputs/TextAreaInputField.tsx
import React from 'react';
import {
  Platform,
  StyleProp,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Props {
  label?: string;
  value?: string;
  onChangeText?: (t: string) => void;
  placeholder?: string;
  error?: string;
  hideError?: boolean;
  mainStyles?: StyleProp<ViewStyle>;
  [key: string]: any;
}

const TextAreaInputField: React.FC<Props> = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  hideError,
  mainStyles,
  ...props
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  return (
    <View style={[{ width: '100%' }, mainStyles]}>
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
          minHeight: Platform.OS === 'ios' ? 150 : 130,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: error ? colors.danger : colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          paddingTop: spacing.sm,
          paddingBottom: spacing.sm,
          marginBottom: hideError || !error ? 4 : 0,
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={Platform.OS === 'ios' ? 6 : 4}
          textAlignVertical="top"
          style={{
            flex: 1,
            color: colors.textPrimary,
            fontSize: 15,
            fontFamily: theme.fonts.regular,
            paddingTop: 0,
            includeFontPadding: false,
          }}
          {...props}
        />
      </View>
      {!hideError && error ? (
        <Text
          variant="caption"
          color="danger"
          style={{ marginBottom: 12, marginLeft: 4 }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export default TextAreaInputField;