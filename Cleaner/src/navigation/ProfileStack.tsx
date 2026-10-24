// src/navigation/ProfileStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ProfileStackParamList } from './types';

import ProfileScreen from '../screens/profile/ProfileScreen';
import ProfileInfoScreen from '../screens/profile/ProfileInfo';
import EditProfileScreen from '../screens/profile/EditProfileInfomation';
import EditProfileOtpScreen from '../screens/profile/EditProfileOtp';
import ChangePasswordScreen from '../screens/profile/ChangePasswordScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import ContactUsScreen from '../screens/profile/ContactUs';
import ContactSupportScreen from '../screens/profile/ContactSupport';
import InviteFriendsScreen from '../screens/profile/InviteFriends';
import DeleteAccountScreen from '../screens/profile/DeleteAccountScreen';
import UpdateDocumentsScreen from '../screens/profile/UpdateDocuments';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="ProfileInfo" component={ProfileInfoScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="EditProfileOtp" component={EditProfileOtpScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="ContactUs" component={ContactUsScreen} />
      <Stack.Screen name="ContactSupport" component={ContactSupportScreen} />
      <Stack.Screen name="InviteFriends" component={InviteFriendsScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="UpdateDocuments" component={UpdateDocumentsScreen} />
    </Stack.Navigator>
  );
}