// src/ui/Divider.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useTheme } from '../theme';

export interface DividerProps {
  vertical?: boolean;
  inset?: number;
  style?: ViewStyle;
}

export const Divider: React.FC<DividerProps> = ({ vertical, inset = 0, style }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        vertical
          ? { width: 1, height: '100%', backgroundColor: theme.colors.divider }
          : { height: 1, width: '100%', backgroundColor: theme.colors.divider },
        vertical ? { marginVertical: inset } : { marginHorizontal: inset },
        style,
      ]}
    />
  );
};

export default Divider;