// src/screens/chat/MyChat.tsx
import React from 'react';
import { View, Image, TouchableOpacity, ActivityIndicator } from 'react-native';

import { useTheme } from '@theme';
import { Text } from '@ui';
import { useAppTranslation } from '../../i18n';
import { formatTime } from '../../lib/format';
import type { ChatMessage } from '../../domain/models/chat';

interface Props {
  message: ChatMessage;
  status?: 'sending' | 'success' | 'failed';
  onRetry?: () => void;
}

export default function MyChat({ message, status, onRetry }: Props) {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, radius } = theme;

  const isImage = message.type === 'image';

  return (
    <View
      style={{
        alignSelf: 'flex-end',
        maxWidth: '78%',
        marginTop: spacing.sm,
        alignItems: 'flex-end',
      }}
    >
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
            backgroundColor: colors.primary,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: 18,
            borderBottomRightRadius: 4,
          }}
        >
          <Text
            variant="body"
            style={{ color: colors.textOnPrimary, fontSize: 14, lineHeight: 20 }}
          >
            {message.message}
          </Text>
        </View>
      )}

      {/* Meta row */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          marginTop: 3,
        }}
      >
        <Text variant="caption" style={{ fontSize: 10, color: colors.textMuted }}>
          {formatTime(message.created_at)}
        </Text>

        {status === 'sending' && (
          <ActivityIndicator size="small" color={colors.textMuted} />
        )}

        {status === 'failed' && (
          <TouchableOpacity onPress={onRetry} hitSlop={6}>
            <Text
              variant="caption"
              style={{ fontSize: 10, color: colors.danger, fontWeight: '600' }}
            >
              · {t('chat.retry', { defaultValue: 'Retry' })}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}