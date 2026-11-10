// Cleaner/components/Buttons/IconButton.tsx
import React from 'react';
import { StyleProp, TouchableOpacity, ViewStyle } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

import { useTheme } from '@theme';

interface Props {
  type: 'arrow-right' | 'arrow-left';
  setToEnd?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const IconButton: React.FC<Props> = ({ type, setToEnd, onPress, disabled, style }) => {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        {
          backgroundColor: theme.colors.primary,
          padding: 8,
          marginVertical: 12,
          height: 40,
          width: 100,
          borderRadius: theme.radius.sm,
          flexDirection: 'row',
          justifyContent: 'center',
          alignSelf: setToEnd ? 'flex-end' : 'flex-start',
          alignItems: 'center',
          opacity: disabled ? 0.8 : 1,
        },
        style,
      ]}
    >
      <FontAwesome5
        name={type}
        color={theme.colors.textInverse}
        size={20}
        iconStyle="solid"
      />
    </TouchableOpacity>
  );
};

export default IconButton;