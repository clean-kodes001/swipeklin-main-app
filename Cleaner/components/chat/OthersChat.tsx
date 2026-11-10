// Cleaner/components/chat/OthersChat.tsx
import React from 'react';
import { Image, Pressable, View } from 'react-native';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Props {
  avatar?: string;
  message: string;
  time: string;
  first_name?: string;
  messageType?: 'text' | 'image';
  onImagePress?: () => void;
}

const OthersChat: React.FC<Props> = ({
  message,
  time,
  first_name,
  messageType,
  onImagePress,
}) => {
  const { theme } = useTheme();
  const { colors, radius } = theme;
  const isImage = messageType === 'image';

  return (
    <View style={{ flexDirection: 'row', marginBottom: 18, maxWidth: '84%' }}>
      <View>
        <Text variant="caption" capitalized={true} style={{ color: colors.textSecondary, fontSize: 10, marginVertical: 4 }}>
          {first_name ?? ''}
        </Text>
        {isImage ? (
          <Pressable onPress={onImagePress} style={{ borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceMuted }}>
            <Image source={{ uri: message }} style={{ width: 200, height: 200 }} resizeMode="cover" />
          </Pressable>
        ) : (
          <View
            style={{
              backgroundColor: colors.surfaceMuted,
              paddingVertical: 8,
              paddingHorizontal: 16,
              borderRadius: radius.md,
            }}
          >
            <Text variant="bodySmall" style={{ color: colors.textPrimary, fontSize: 14, lineHeight: 24 }}>
              {message}
            </Text>
          </View>
        )}
        <Text variant="caption" color="textMuted" style={{ marginVertical: 4, fontSize: 10 }}>
          {time}
        </Text>
      </View>
    </View>
  );
};

export default OthersChat;