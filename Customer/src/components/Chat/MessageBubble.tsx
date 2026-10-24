// src/components/Chat/MessageBubble.tsx
import React from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from '../../ui';
import { formatTime } from '../../lib/format';
import type { ChatMessage } from '../../domain/models/chat';

interface Props {
  message: ChatMessage;
  isMine: boolean;
  showAvatar?: boolean;
  avatarUri?: string | null;
  isFirstInGroup?: boolean;
  onRetry?: () => void;
}

const MessageBubble: React.FC<Props> = ({
  message,
  isMine,
  showAvatar,
  avatarUri,
  isFirstInGroup = true,
  onRetry,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const bubbleColor = isMine
    ? colors.primary
    : colors.surfaceMuted ?? `${colors.primary}0A`;
  const textColor = isMine ? '#FFFFFF' : colors.textPrimary;

  return (
    <View
      style={{
        flexDirection: 'row',
        marginTop: isFirstInGroup ? spacing.sm : 2,
        justifyContent: isMine ? 'flex-end' : 'flex-start',
        alignItems: 'flex-end',
        gap: 6,
      }}
    >
      {/* Avatar slot — only render avatar on first message in group */}
      {!isMine && (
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
                overflow: 'hidden',
              }}
            >
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={{ width: '100%', height: '100%' }}
                />
              ) : (
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: '#FFFFFF',
                  }}
                >
                  {message.senderName?.charAt(0) ?? '?'}
                </Text>
              )}
            </View>
          )}
        </View>
      )}

      <View
        style={{
          maxWidth: '76%',
          borderRadius: 18,
          // Tail: first message in group gets a flattened corner on the sender side
          borderTopLeftRadius: isMine ? 18 : isFirstInGroup ? 4 : 18,
          borderTopRightRadius: isMine ? (isFirstInGroup ? 4 : 18) : 18,
          backgroundColor: bubbleColor,
          paddingHorizontal: spacing.md,
          paddingTop: spacing.sm,
          paddingBottom: 6,
        }}
      >
        {message.imageUri && (
          <Image
            source={{ uri: message.imageUri }}
            style={{
              width: 200,
              height: 200,
              borderRadius: 12,
              marginBottom: message.text ? spacing.sm : 0,
            }}
          />
        )}

        {message.text ? (
          <Text
            variant="body"
            style={{
              color: textColor,
              fontSize: 14,
              lineHeight: 20,
            }}
          >
            {message.text}
          </Text>
        ) : null}

        {/* Meta row: time + status */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 4,
            marginTop: 3,
          }}
        >
          <Text
            variant="caption"
            style={{
              color: isMine ? 'rgba(255,255,255,0.65)' : colors.textMuted,
              fontSize: 10,
            }}
          >
            {formatTime(message.createdAt)}
          </Text>
          {message.status === 'failed' && isMine && (
            <TouchableOpacity onPress={onRetry} hitSlop={6}>
              <Text
                variant="caption"
                style={{ color: colors.danger, fontSize: 10 }}
              >
                · retry
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

export default MessageBubble;