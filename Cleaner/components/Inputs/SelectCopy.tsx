// Cleaner/components/Inputs/SelectCopy.tsx
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { Picker } from '@react-native-picker/picker';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Item { label: string; value: any }
interface Props {
  label?: string;
  mt?: number;
  error?: string;
  hideError?: boolean;
  value?: any;
  list: Item[];
  fullWidth?: boolean;
  width?: number | string;
  disabled?: boolean;
  multiple?: boolean;
  onChangeText: (value: any) => void;
  style?: StyleProp<ViewStyle>;
}

const SelectCopy: React.FC<Props> = ({
  label,
  mt,
  error,
  hideError,
  onChangeText,
  value,
  list,
  fullWidth,
  width,
  disabled,
  style,
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  return (
    <View
      style={[
        {
          marginTop: mt ?? spacing.md,
          width: fullWidth ? '100%' : width ?? '47%',
        },
        style,
      ]}
    >
      {label ? (
        <Text variant="label" color="textSecondary" style={{ marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}
      <View
        style={{
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: error ? colors.danger : colors.border,
          backgroundColor: colors.surface,
          height: 52,
          justifyContent: 'center',
        }}
      >
        <Picker
          selectedValue={value}
          onValueChange={onChangeText}
          enabled={!disabled}
          dropdownIconColor={colors.textPrimary}
          style={{
            color: colors.textPrimary,
            backgroundColor: 'transparent',
            fontFamily: theme.fonts.regular,
          }}
        >
          {list.map(item => (
            <Picker.Item
              key={String(item.value)}
              label={item.label}
              value={item.value}
              color={colors.textPrimary}
            />
          ))}
        </Picker>
      </View>
      {!hideError && error ? (
        <Text variant="caption" color="danger" style={{ marginTop: 4, marginLeft: 4 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export default SelectCopy;