// Cleaner/ui/Divider.tsx
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useTheme } from '@theme';

interface Props {
  style?: StyleProp<ViewStyle>;
  /** Vertical inset from the horizontal edges */
  inset?: number;
  /** Slightly stronger for separating major sections */
  strong?: boolean;
}

export const Divider: React.FC<Props> = ({ style, inset = 0, strong }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        {
          height: 1,
          marginHorizontal: inset,
          backgroundColor: strong ? theme.colors.borderStrong : theme.colors.divider,
        },
        style,
      ]}
    />
  );
};

export default Divider;