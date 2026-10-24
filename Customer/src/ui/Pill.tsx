// src/ui/Pill.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

export type PillTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface PillProps {
  label: string;
  tone?: PillTone;
  style?: ViewStyle;
}

export const Pill: React.FC<PillProps> = ({ label, tone = 'neutral', style }) => {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const map = {
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    info: { bg: colors.infoSoft, fg: colors.info },
  }[tone];

  return (
    <View
      style={[
        {
          paddingHorizontal: spacing.md,
          paddingVertical: 4,
          borderRadius: radius.pill,
          backgroundColor: map.bg,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      <Text variant="caption" style={{ color: map.fg }}>
        {label}
      </Text>
    </View>
  );
};

export default Pill;