// Cleaner/components/Inputs/CheckBox.tsx
import React from 'react';
import { StyleProp, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Props {
  title?: string | React.ReactNode;
  value: boolean;
  onValueChange: (next: boolean) => void;
  containerStyles?: StyleProp<ViewStyle>;
  cbStyles?: StyleProp<ViewStyle>;
  textStyle?: any;
  invertPosition?: boolean;
  disabled?: boolean;
}

const CheckBox: React.FC<Props> = ({
  title,
  value,
  onValueChange,
  containerStyles,
  cbStyles,
  textStyle,
  invertPosition,
  disabled,
}) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const toggle = () => {
    if (!disabled) onValueChange(!value);
  };

  const box = (
    <TouchableOpacity
      onPress={toggle}
      activeOpacity={0.8}
      style={[
        {
          width: 22,
          height: 22,
          borderRadius: 6,
          borderWidth: value ? 0 : 1.5,
          borderColor: colors.borderStrong,
          backgroundColor: value ? colors.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        },
        cbStyles,
      ]}
    >
      {value ? <Feather name="check" size={14} color={colors.textInverse} /> : null}
    </TouchableOpacity>
  );

  const label =
    typeof title === 'string' ? (
      <Text
        variant="bodySmall"
        color={disabled ? 'textMuted' : 'textSecondary'}
        onPress={toggle}
        style={[{ flex: 1, lineHeight: 20 }, textStyle]}
      >
        {title}
      </Text>
    ) : title ? (
      <View style={{ flex: 1 }}>{title}</View>
    ) : null;

  return (
    <View
      style={[
        {
          paddingVertical: spacing.sm,
          width: '100%',
          flexDirection: 'row',
          gap: spacing.sm,
          alignItems: 'flex-start',
          opacity: disabled ? 0.5 : 1,
        },
        containerStyles,
      ]}
    >
      {invertPosition ? label : null}
      {box}
      {!invertPosition ? label : null}
    </View>
  );
};

export default CheckBox;