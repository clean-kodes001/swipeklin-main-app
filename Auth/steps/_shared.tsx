// src/components/Auth/steps/_shared.tsx
// Shared bits used across auth steps (header with step dots, etc).
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../Customer/src/theme';

export const HeaderWithStep: React.FC<{
  onBack: () => void;
  active?: 1 | 2 | 3;
}> = ({ onBack, active }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
      }}
    >
      <TouchableOpacity onPress={onBack} hitSlop={8} style={{ width: 32 }}>
        <Feather name="chevron-left" size={26} color={colors.textPrimary} />
      </TouchableOpacity>

      {active ? (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[1, 2, 3].map((i) => (
            <View
              key={i}
              style={{
                height: 4,
                width: active === i ? 32 : 20,
                borderRadius: 2,
                backgroundColor: active === i ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>
      ) : (
        <View />
      )}

      <View style={{ width: 32 }} />
    </View>
  );
};