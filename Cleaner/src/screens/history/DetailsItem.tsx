// src/screens/history/DetailsItem.tsx
import React from 'react';
import { View } from 'react-native';
import { Text } from '@ui';
import { useTheme } from '@theme';

interface Props {
  title: string;
  value?: string | number | null;
  /** Optional unit that gets appended to the value with a space, e.g. "km" */
  unit?: string;
}

export default function DetailsItem({ title, value, unit }: Props) {
  const { theme } = useTheme();
  const { spacing } = theme;

  const display =
    value === null || value === undefined || value === ''
      ? '—'
      : unit
      ? `${value} ${unit}`
      : String(value);

  return (
    <View style={{ gap: 4, flex: 1, minWidth: 130 }}>
      <Text
        variant="caption"
        color="textMuted"
        numberOfLines={1}
        style={{ fontSize: 12 }}
      >
        {title}
      </Text>
      <Text
        variant="bodySmall"
        color="textPrimary"
        numberOfLines={3}
        style={{ fontSize: 14, fontWeight: '600', lineHeight: 20 }}
      >
        {display}
      </Text>
    </View>
  );
}