// src/ui/EmptyState.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Text } from './Text';

export interface EmptyStateProps {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  description?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox',
  title,
  description,
  action,
  style,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <View
      style={[
        {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing.xxl,
          paddingVertical: spacing.huge,
        },
        style,
      ]}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: radius.pill,
          backgroundColor: colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.lg,
        }}
      >
        <Feather name={icon} size={28} color={colors.textMuted} />
      </View>
      <Text variant="h3" align="center" style={{ marginBottom: spacing.xs }}>
        {title}
      </Text>
      {description && (
        <Text
          variant="body"
          color="textSecondary"
          align="center"
          style={{ marginBottom: spacing.lg }}
        >
          {description}
        </Text>
      )}
      {action}
    </View>
  );
};

export default EmptyState;