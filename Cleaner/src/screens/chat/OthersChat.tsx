// src/screens/chat/OthersChat.tsx
import React from 'react';
import { View, Image } from 'react-native';

import { useTheme } from '@theme';
import { Text } from '@ui';
import { formatTime } from '../../lib/format';
import type { ChatMessage } from '../../domain/models/chat';

interface Props {
  message: ChatMessage;
  showAvatar?: boolean;
  isFirstInGroup?: boolean;
}

export default function OthersChat({ message, showAvatar, isFirstInGroup }: Props) {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const isImage = message.type === 'image';
  const senderName = message.sender?.name ?? '';

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 6,
        marginTop: isFirstInGroup ? spacing.sm : 2,
        maxWidth: '84%',
      }}
    >
      {/* Avatar slot (kept for alignment across a group) */}
      <View style={{ width: 28, height: 28 }}>
        {showAvatar && (
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>
              {(senderName[0] ?? '?').toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      <View>
        {showAvatar && senderName ? (
          <Text
            variant="caption"
            color="textMuted"
            style={{ fontSize: 10, marginBottom: 2, marginLeft: 2 }}
          >
            {senderName}
          </Text>
        ) : null}

        {isImage ? (
          <View
            style={{
              borderRadius: radius.lg,
              overflow: 'hidden',
              backgroundColor: colors.surfaceMuted,
            }}
          >
            <Image
              source={{ uri: message.message }}
              style={{ width: 220, height: 220 }}
              resizeMode="cover"
            />
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors.surfaceMuted,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderRadius: 18,
              borderBottomLeftRadius: 4,
            }}
          >
            <Text variant="body" style={{ fontSize: 14, lineHeight: 20 }}>
              {message.message}
            </Text>
          </View>
        )}

        <Text
          variant="caption"
          style={{
            fontSize: 10,
            color: colors.textMuted,
            marginTop: 3,
            marginLeft: 2,
          }}
        >
          {formatTime(message.created_at)}
        </Text>
      </View>
    </View>
  );
}