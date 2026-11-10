// Cleaner/ui/EmptyState.tsx
import React from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { Text } from './Text';

interface Props {
  text: string;
  /** Optional feather icon above the text */
  icon?: keyof typeof Feather.glyphMap;
  /** Optional action below the text */
  action?: React.ReactNode;
}

export const EmptyState: React.FC<Props> = ({ text, icon = 'inbox', action }) => {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xl }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: theme.colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: theme.spacing.md,
        }}
      >
        <Feather name={icon} size={28} color={theme.colors.textMuted} />
      </View>
      <Text variant="body" color="textSecondary" align="center">
        {text}
      </Text>
      {action ? <View style={{ marginTop: theme.spacing.lg }}>{action}</View> : null}
    </View>
  );
};

export default EmptyState;