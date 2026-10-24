// src/ui/Spinner.tsx
import React from 'react';
import { ActivityIndicator, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme';

export interface SpinnerProps {
  size?: 'small' | 'large';
  center?: boolean;
  style?: ViewStyle;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 'small', center, style }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        center && { flex: 1, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}
    >
      <ActivityIndicator size={size} color={theme.colors.primary} />
    </View>
  );
};

export default Spinner;