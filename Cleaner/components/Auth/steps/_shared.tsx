// Cleaner/components/Auth/steps/_shared.tsx
import React from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';

interface Props {
  onBack: () => void;
  /** 1 = email, 2 = password, 3 = profile */
  active?: 1 | 2 | 3;
}

export const HeaderWithStep: React.FC<Props> = ({ onBack, active }) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
      }}
    >
      <Pressable
        onPress={onBack}
        hitSlop={10}
        style={{
          width: 40,
          height: 40,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surfaceMuted,
        }}
      >
        <Feather name="chevron-left" size={22} color={colors.textPrimary} />
      </Pressable>

      {active ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          {[1, 2, 3].map(i => {
            const isActive = active === i;
            const isDone = active > i;
            return (
              <View
                key={i}
                style={{
                  height: 6,
                  width: isActive ? 28 : 8,
                  borderRadius: 3,
                  backgroundColor: isActive
                    ? colors.primary
                    : isDone
                    ? colors.primarySoft
                    : colors.border,
                }}
              />
            );
          })}
        </View>
      ) : (
        <View style={{ width: 40 }} />
      )}

      <View style={{ width: 40 }} />
    </View>
  );
};