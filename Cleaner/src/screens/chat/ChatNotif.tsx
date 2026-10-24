// src/screens/chat/ChatNotif.tsx
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@theme';
import { Text } from '@ui';

interface Props {
  text: string;
}

export default function ChatNotif({ text }: Props) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <View
      style={{
        alignSelf: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: colors.surfaceMuted,
        marginVertical: spacing.sm,
        maxWidth: '80%',
      }}
    >
      <Text
        variant="caption"
        color="textMuted"
        align="center"
        style={{ fontSize: 11 }}
      >
        {text}
      </Text>
    </View>
  );
}