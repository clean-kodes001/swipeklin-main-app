// Cleaner/components/Buttons/FuntionButton.tsx
import React from 'react';
import { ActivityIndicator, StyleProp, TextStyle, TouchableOpacity, ViewStyle } from 'react-native';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Props {
  name: string;
  loading?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
}

const FuntionButton: React.FC<Props> = ({
  name,
  loading,
  onPress,
  style,
  textStyle,
  disabled,
}) => {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        {
          backgroundColor: theme.colors.primary,
          paddingHorizontal: 12,
          paddingVertical: 8,
          marginVertical: 12,
          height: 40,
          minWidth: 130,
          borderRadius: theme.radius.sm,
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          alignSelf: 'flex-end',
          opacity: disabled ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.textInverse} size="small" />
      ) : (
        <Text
          variant="body"
          weight="semibold"
          color="textInverse"
          align="center"
          style={[{ fontSize: 16 }, textStyle]}
        >
          {name}
        </Text>
      )}
    </TouchableOpacity>
  );
};

export default FuntionButton;