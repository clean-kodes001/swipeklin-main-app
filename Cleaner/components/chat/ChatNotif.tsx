// Cleaner/components/chat/ChatNotif.tsx
import React from 'react';
import { View } from 'react-native';

import { Text } from '../../ui';
import { useTheme } from '@theme';

const ChatNotif: React.FC<{ info: string }> = ({ info }) => {
  const { theme } = useTheme();
  return (
    <View
      style={{
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 16,
      }}
    >
      <View style={{ height: 1, backgroundColor: theme.colors.divider, flex: 1 }} />
      <View
        style={{
          minWidth: 151,
          height: 24,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text variant="caption" color="textSecondary" style={{ fontSize: 9, marginHorizontal: 12 }}>
          {info}
        </Text>
      </View>
      <View style={{ height: 1, backgroundColor: theme.colors.divider, flex: 1 }} />
    </View>
  );
};

export default ChatNotif;