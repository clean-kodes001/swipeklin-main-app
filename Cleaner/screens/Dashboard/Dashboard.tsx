// Cleaner/screens/Dashboard/Dashboard.tsx
import React from 'react';
import { View } from 'react-native';
import { useSelector } from 'react-redux';

import { Screen, Text, LoadingOverlay } from '../../ui';
import { useTheme } from '@theme';
import MainTabs from '../../navigation/MainTabs';
import BlockingRequestModal from '../../components/Dashboard/BlockingRequestModal';

const Dashboard: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useSelector((s: any) => s.user);
  const pending = useSelector((s: any) => s.user.pending);

  if (!user) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="body" color="textMuted">Loading…</Text>
        </View>
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <MainTabs />
      <BlockingRequestModal />
      {pending ? <LoadingOverlay /> : null}
    </View>
  );
};

export default Dashboard;