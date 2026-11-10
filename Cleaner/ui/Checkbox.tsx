// Cleaner/ui/Checkbox.tsx
import React from 'react';
import { Pressable, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { Text } from './Text';

interface Props {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
  style?: ViewStyle;
}

export const Checkbox: React.FC<Props> = ({
  checked,
  onChange,
  label,
  disabled,
  style,
}) => {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={disabled ? undefined : () => onChange(!checked)}
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, opacity: disabled ? 0.5 : 1 },
        style,
      ]}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 6,
          borderWidth: checked ? 0 : 1.5,
          borderColor: theme.colors.borderStrong,
          backgroundColor: checked ? theme.colors.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? (
          <Feather name="check" size={14} color={theme.colors.textInverse} />
        ) : null}
      </View>
      {label ? (
        <Text variant="body" color="textPrimary" style={{ flex: 1 }}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
};

export default Checkbox;