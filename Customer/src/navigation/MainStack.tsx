// Customer/src/navigation/MainStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { MainStackParamList } from './types';
import MainTabs from './MainTabs';

import BookingDetailsScreen from '../components/Booking/BookingDetailsScreen';
import EditBookingScreen from '../components/Booking/EditBookingScreen';
import ActiveCleanScreen from '../components/ActiveClean/ActiveCleanScreen';
import ChatRoomScreen from '../components/Chat/ChatRoomScreen';
import RatingScreen from '../components/Rating/RatingScreen';
import PaymentDetailsScreen from '../components/Payments/PaymentDetailsScreen';
import CardsScreen from '../components/Payments/CardsScreen';
import HistoryDetailsScreen from '../components/History/HistoryDetailsScreen';
import EditProfileScreen from '../components/Profile/EditProfileScreen';
import SettingsScreen from '../components/Profile/SettingsScreen';
import InviteFriendsScreen from '../components/Profile/InviteFriendsScreen';
import ContactUsScreen from '../components/Profile/ContactUsScreen';
import DeleteAccountScreen from '../components/Profile/DeleteAccountScreen';
import ChangePasswordScreen from '../components/Profile/ChangePasswordScreen';
import EditProfileOtpScreen from '../components/Profile/EditProfileOtpScreen';
import ViewImagesScreen from '../components/History/ViewImagesScreen';
import BookingSuccessScreen from '../components/Home/BookingSuccessScreen';

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} />
      <Stack.Screen name="EditBooking" component={EditBookingScreen} />
      <Stack.Screen name="HistoryDetails" component={HistoryDetailsScreen} />
      <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} />
      <Stack.Screen
        name="ActiveClean"
        component={ActiveCleanScreen}
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
      <Stack.Screen name="Rating" component={RatingScreen} />
      <Stack.Screen name="PaymentDetails" component={PaymentDetailsScreen} />
      <Stack.Screen name="PaymentMethod" component={CardsScreen} />
<Stack.Screen
  name="BookingSuccess"
  component={BookingSuccessScreen}
  options={{ headerShown: false, gestureEnabled: false }}
/>

      <Stack.Screen
  name="viewimages"
  component={ViewImagesScreen}
  options={{ headerShown: false }}
/>

      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="ContactUs" component={ContactUsScreen} />
      <Stack.Screen name="InviteFriends" component={InviteFriendsScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen
        name="EditProfileOtp"
        component={EditProfileOtpScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}