// src/navigation/MainStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { MainStackParamList } from './types';

import MainTabs from './MainTabs';

// Active job
import ActiveCleanScreen from '../screens/dashboard/CleanDetails';
import AmendScreen from '../screens/dashboard/Amend';

// History
import HistoryDetailsScreen from '../screens/history/HistoryDetails';

// Payments
import PaymentDetailsScreen from '../screens/dashboard/payments/PaymentDetails';
import AccountInfoScreen from '../screens/dashboard/payments/AccountInfomation';

// Chat
import ChatRoomScreen from '../screens/chat/ChatRoom';

// Rating
import RateScreen from '../screens/dashboard/Rate';

// Extra
import ViewImagesScreen from '../screens/extra/ViewImages';

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} />

      <Stack.Screen
        name="ActiveClean"
        component={ActiveCleanScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen name="Amend" component={AmendScreen} />

      <Stack.Screen name="HistoryDetails" component={HistoryDetailsScreen} />
      <Stack.Screen name="PaymentDetails" component={PaymentDetailsScreen} />
      <Stack.Screen name="AccountInfo" component={AccountInfoScreen} />

      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
      <Stack.Screen name="Rate" component={RateScreen} />

      <Stack.Screen
        name="ViewImages"
        component={ViewImagesScreen}
        options={{ animation: 'fade', presentation: 'transparentModal' }}
      />
    </Stack.Navigator>
  );
}