// Cleaner/screens/Dashboard/Payment/PaymentDetails.tsx
import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { Screen, Head } from '../../../ui';

const PaymentDetails: React.FC = () => {
  const navigation = useNavigation<any>();
  return (
    <Screen edges={['top', 'bottom']} padded>
      <Head pageTitle="" type={2} navigation={navigation} />
      <View style={{ flex: 1 }} />
    </Screen>
  );
};

export default PaymentDetails;