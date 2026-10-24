// src/ui/Checkbox.tsx
import React from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Text } from './Text';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  disabled,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <Pressable
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.xs,
          borderWidth: 1.5,
          borderColor: checked ? colors.primary : colors.borderStrong,
          backgroundColor: checked ? colors.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 1,
        }}
      >
        {checked && <Feather name="check" size={14} color={colors.textOnPrimary} />}
      </View>
      {label && (
        <Text variant="body" style={{ marginLeft: spacing.sm, flex: 1 }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
};

export default Checkbox;