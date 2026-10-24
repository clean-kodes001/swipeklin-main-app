// src/navigation/MainStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainStackParamList } from './types';
import MainTabs from './MainTabs';

import BookingDetailsScreen from '../components/Booking/BookingDetailsScreen';
import EditBookingScreen from '../components/Booking/EditBookingScreen';
import ActiveCleanScreen from '../components/ActiveClean/ActiveCleanScreen';
import ChatRoomScreen from '../components/Chat/ChatRoomScreen';
import RatingScreen from '../components/Rating/RatingScreen';
import PaymentDetailsScreen from '../components/Payments/PaymentDetailsScreen';
import { CardsScreen } from '../components/Payments/CardsScreen';
import HistoryDetailsScreen from '../components/History/HistoryDetailsScreen';

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} />
      <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} />
      <Stack.Screen name="EditBooking" component={EditBookingScreen} />
      {/* History details — reuses BookingDetailsScreen since it already
          renders any booking by id and gates buttons by status */}
      <Stack.Screen
        name="HistoryDetails"
        component={HistoryDetailsScreen}
      />
      <Stack.Screen
        name="ActiveClean"
        component={ActiveCleanScreen}
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
      <Stack.Screen name="Rating" component={RatingScreen} />
      <Stack.Screen name="PaymentDetails" component={PaymentDetailsScreen} />
      <Stack.Screen name="PaymentMethod" component={CardsScreen} />
    </Stack.Navigator>
  );
}