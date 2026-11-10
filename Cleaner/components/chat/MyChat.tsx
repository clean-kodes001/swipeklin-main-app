// Cleaner/components/chat/MyChat.tsx
import React from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';
import { postChat } from '../../store/actions/chats/postChat';

interface Props {
  message: string;
  time: string;
  isLastItem?: boolean;
  messageType?: 'text' | 'image';
  onImagePress?: () => void;
}

const MyChat: React.FC<Props> = ({
  message,
  time,
  isLastItem,
  messageType,
  onImagePress,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, radius } = theme;
  const { lastMessageStatus } = useSelector((s: any) => s.chat);
  const dispatch = useDispatch();
  const isImage = messageType === 'image';

  const handleResend = () => {
    if (isImage) return;
    dispatch(postChat({ payload: { message }, cb: () => {} } as any) as any);
  };

  return (
    <Pressable
      onPress={lastMessageStatus === 'failed' && !isImage ? handleResend : undefined}
      style={{
        alignSelf: 'flex-end',
        alignItems: 'flex-end',
        marginBottom: 18,
        maxWidth: '85%',
      }}
    >
      {isImage ? (
        <Pressable onPress={onImagePress} style={{ borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceMuted }}>
          <Image source={{ uri: message }} style={{ width: 200, height: 200 }} resizeMode="cover" />
        </Pressable>
      ) : (
        <View
          style={{
            backgroundColor: colors.primary,
            paddingVertical: 8,
            paddingHorizontal: 16,
            borderRadius: radius.md,
          }}
        >
          <Text variant="bodySmall" color="textInverse" style={{ fontSize: 14, lineHeight: 24 }}>
            {message}
          </Text>
        </View>
      )}
      {isLastItem && lastMessageStatus === 'sending' ? (
        <ActivityIndicator style={{ marginRight: 12, marginTop: 4 }} color={colors.primary} />
      ) : isLastItem && lastMessageStatus === 'failed' && !isImage ? (
        <Text variant="caption" weight="semibold" color="primary" style={{ marginRight: 8, marginTop: 4, fontSize: 10 }}>
          {t('otp.resend')}
        </Text>
      ) : (
        <Text variant="caption" color="textMuted" style={{ marginVertical: 4, fontSize: 10 }}>
          {time}
        </Text>
      )}
    </Pressable>
  );
};

export default MyChat;