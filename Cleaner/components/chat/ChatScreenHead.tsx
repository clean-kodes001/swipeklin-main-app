// Cleaner/components/chat/ChatScreenHead.tsx
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '../../ui';
import { useTheme } from '@theme';

interface Props {
  navigation?: any;
  sender?: any;
}

const ChatScreenHead: React.FC<Props> = ({ sender }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  return (
    <View
      style={{
        marginHorizontal: 18,
        marginVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Text variant="body" weight="semibold" style={{ fontSize: 18 }}>
        {sender?.name ?? ''}
      </Text>
      <Text variant="bodySmall" style={{ color: theme.colors.success }}>
        {t('chat.online_status')}
      </Text>
    </View>
  );
};

export default ChatScreenHead;