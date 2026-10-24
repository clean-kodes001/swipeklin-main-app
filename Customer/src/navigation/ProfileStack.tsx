// src/navigation/ProfileStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProfileScreen from '../components/Profile/ProfileScreen';
import EditProfileScreen from '../components/Profile/EditProfileScreen';
import SettingsScreen from '../components/Profile/SettingsScreen';
import ContactUsScreen from '../components/Profile/ContactUsScreen';
import InviteFriendsScreen from '../components/Profile/InviteFriendsScreen';
import DeleteAccountScreen from '../components/Profile/DeleteAccountScreen';
import ChangePasswordScreen from '../components/Profile/ChangePasswordScreen';

export type ProfileStackParamList = {
  ProfileHome: undefined;
  EditProfile: undefined;
  Settings: undefined;
  ContactUs: undefined;
  InviteFriends: undefined;
  DeleteAccount: undefined;
    ChangePassword: undefined;  
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="ContactUs" component={ContactUsScreen} />
      <Stack.Screen name="InviteFriends" component={InviteFriendsScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />

    </Stack.Navigator>
  );
}