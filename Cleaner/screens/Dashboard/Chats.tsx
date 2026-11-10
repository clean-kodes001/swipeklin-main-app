// Cleaner/screens/Dashboard/Chats.tsx
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Screen, Text } from '../../ui';

const Chats: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text variant="body" align="center">
        {t('cleanerDashboard.chats_in_development')}
      </Text>
    </Screen>
  );
};

export default Chats;