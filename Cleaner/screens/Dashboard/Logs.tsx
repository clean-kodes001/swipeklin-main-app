// Cleaner/screens/Dashboard/Logs.tsx
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import { Screen, Text } from '../../ui';
import { useTheme } from '@theme';

const Logs: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors } = theme;
  const { logs } = useSelector((s: any) => s.log);

  return (
    <Screen padded>
      <View
        style={{
          paddingVertical: 12,
          alignItems: 'center',
          width: '100%',
          marginVertical: 8,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <Text variant="h3">{t('logs.title')}</Text>
      </View>
      <ScrollView>
        <Text variant="bodySmall">{JSON.stringify(logs, null, 2)}</Text>
      </ScrollView>
    </Screen>
  );
};

export default Logs;