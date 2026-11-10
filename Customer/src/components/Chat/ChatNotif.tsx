// src/components/Chat/ChatNotif.tsx
//
// Centered date/system-notification row inside the chat list.
//
//     ────────────   [ Today ]   ────────────
//
// Text sits inside a light-gray pill; hairlines flank it on both sides.
//
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@theme';
import { Text } from '../../ui';

interface Props {
  /** Text shown in the center — e.g. "Today", "Yesterday", or a system message */
  label: string;
}

const ChatNotif: React.FC<Props> = ({ label }) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme as any;

  const lineColor =
    (colors && (colors.divider ?? colors.border ?? colors.borderColor)) ||
    '#C4C4C4';

  const pillBg =
    (colors && (colors.surfaceMuted ?? colors.background ?? colors.surface)) ||
    '#F2F4F5';

  const textColor =
    (colors && (colors.textMuted ?? colors.grayText)) || '#474747';

  return (
    <View
      style={[
        styles.row,
        {
          marginVertical: spacing?.md ?? 16,
          paddingHorizontal: spacing?.md ?? 16,
        },
      ]}
    >
      <View style={[styles.line, { backgroundColor: lineColor }]} />

      <View style={[styles.pill, { backgroundColor: pillBg }]}>
        <Text style={[styles.text, { color: textColor }]}>{label}</Text>
      </View>

      <View style={[styles.line, { backgroundColor: lineColor }]} />
    </View>
  );
};

export default ChatNotif;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});