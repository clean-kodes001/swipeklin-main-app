// src/components/Chat/MessageBubble.tsx
import React from 'react';
import { View, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '@theme';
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
  onImagePress?: (uri: string) => void;
}

const MessageBubble: React.FC<Props> = ({
  message,
  isMine,
  showAvatar,
  avatarUri,
  isFirstInGroup = true,
  onRetry,
  onImagePress,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme as any;
  const font = {
    regular:
      typography?.fontFamilyRegular ?? typography?.fontFamily ?? undefined,
    medium:
      typography?.fontFamilyMedium ?? typography?.fontFamily ?? undefined,
  };

  const bubbleColor = isMine
    ? colors.primary
    : colors.surfaceMuted ?? `${colors.primary}0A`;
  const textColor = isMine ? '#FFFFFF' : colors.textPrimary;

  const hasImage = !!message.imageUri;
  const hasText = !!message.text && message.text.length > 0;
  const sending = message.status === 'sending';
  const failed = message.status === 'failed';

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
                    fontFamily: font.medium,
                    fontSize: 11,
                    fontWeight: '500',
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
          borderTopLeftRadius: isMine ? 18 : isFirstInGroup ? 4 : 18,
          borderTopRightRadius: isMine ? (isFirstInGroup ? 4 : 18) : 18,
          backgroundColor: bubbleColor,
          paddingHorizontal: hasImage && !hasText ? 3 : spacing.md,
          paddingTop: hasImage && !hasText ? 3 : spacing.sm,
          paddingBottom: hasImage && !hasText ? 3 : 6,
          overflow: 'hidden',
          opacity: sending ? 0.7 : 1,
        }}
      >
        {hasImage && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => onImagePress?.(message.imageUri!)}
            disabled={!onImagePress || sending}
          >
            <Image
              source={{ uri: message.imageUri! }}
              style={{
                width: 220,
                height: 220,
                borderRadius: hasText ? 12 : 15,
                marginBottom: hasText ? spacing.sm : 0,
                backgroundColor: colors.surfaceMuted,
              }}
              resizeMode="cover"
            />
          </TouchableOpacity>
        )}

        {hasText && (
          <Text
            style={{
              fontFamily: font.regular,
              color: textColor,
              fontSize: 14,
              lineHeight: 20,
            }}
          >
            {message.text}
          </Text>
        )}

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 4,
            marginTop: hasImage && !hasText ? 4 : 3,
            paddingHorizontal: hasImage && !hasText ? 6 : 0,
          }}
        >
          <Text
            style={{
              fontFamily: font.regular,
              color: isMine ? 'rgba(255,255,255,0.65)' : colors.textMuted,
              fontSize: 10,
            }}
          >
            {formatTime(message.createdAt)}
          </Text>
          {sending && isMine && (
            <ActivityIndicator
              size="small"
              color="rgba(255,255,255,0.65)"
              style={{ transform: [{ scale: 0.6 }] }}
            />
          )}
          {failed && isMine && (
            <TouchableOpacity onPress={onRetry} hitSlop={6}>
              <Text
                style={{
                  fontFamily: font.regular,
                  color: isMine ? '#FFD5D5' : colors.danger,
                  fontSize: 10,
                  fontWeight: '600',
                }}
              >
                · {require('../../i18n').i18n.t('chat.retry', { defaultValue: 'retry' })}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

export default MessageBubble;