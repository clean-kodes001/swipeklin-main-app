// src/components/Rating/StarPicker.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@theme';

interface Props {
  value: number;
  onChange: (v: number) => void;
  size?: number;
}

const StarPicker: React.FC<Props> = ({ value, onChange, size = 36 }) => {
  const { theme } = useTheme();
  const { spacing } = theme;

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.sm }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <TouchableOpacity key={i} onPress={() => onChange(i)} hitSlop={6}>
          <MaterialCommunityIcons
            name={i <= value ? 'star' : 'star-o'}
            size={size}
            color="#F8C22E"
          />
        </TouchableOpacity>
      ))}
    </View>
  );
};

export default StarPicker;