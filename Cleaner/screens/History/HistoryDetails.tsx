// Cleaner/screens/History/HistoryDetails.tsx
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

import { Screen, Head } from '../../ui';
import { useTheme } from '@theme';
import HistoryItem from '../../components/History/HistoryItem';

const HistoryDetails: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { data } = route.params;

  return (
    <Screen edges={['top', 'bottom']} padded>
      <View style={{ borderBottomWidth: 1, borderBottomColor: colors.divider }}>
        <Head
          pageTitle={t('history.history_details')}
          type={2}
          navigation={navigation}
        />
      </View>
      <ScrollView style={{ flex: 1 }}>
        <HistoryItem type={2} clean={data} />
      </ScrollView>
    </Screen>
  );
};

export default HistoryDetails;