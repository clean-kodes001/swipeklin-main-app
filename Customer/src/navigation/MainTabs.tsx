// src/navigation/MainTabs.tsx
import React from 'react';
import { View, Platform, StyleSheet, useColorScheme } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  MaterialCommunityIcons,
  FontAwesome5,
  Ionicons,
  MaterialIcons,
} from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { useAppTranslation } from '../i18n';
import { TabParamList } from './types';

import HomeScreen from '../components/Home/HomeScreen';
import BookingListScreen from '../components/Booking/BookingListScreen';
import HistoryListScreen from '../components/History/HistoryListScreen';
import PaymentsScreen from '../components/Payments/PaymentsScreen';
import ProfileStack from './ProfileStack';

const Tab = createBottomTabNavigator<TabParamList>();

const TAB_ICONS = {
  Home: (color: string, size: number) => (
    <MaterialCommunityIcons name="home" size={size} color={color} />
  ),
  Schedule: (color: string, size: number) => (
    <MaterialIcons name="event" size={size} color={color} />
  ),
  History: (color: string, size: number) => (
    <MaterialIcons name="history" size={size} color={color} />
  ),
  Payments: (color: string, size: number) => (
    <FontAwesome5 name="credit-card" size={size * 0.82} color={color} solid />
  ),
  Profile: (color: string, size: number) => (
    <Ionicons name="person" size={size} color={color} />
  ),
};

export default function MainTabs() {
  const { theme, preference } = useTheme();
  const { t } = useAppTranslation();
  const { colors } = theme;
  const insets = useSafeAreaInsets();

  const systemScheme = useColorScheme();
  const effectiveTheme =
    preference === 'system' ? systemScheme ?? 'light' : preference;
  const isDark = effectiveTheme === 'dark';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,

        tabBarStyle: {
          // Flat bar — full width, sits at the bottom
          backgroundColor: colors.surface,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 6,
          paddingHorizontal: 8,
          // Remove any prior absolute positioning
          position: 'relative',
          elevation: 0,
        },

        tabBarItemStyle: {
          paddingVertical: 4,
          justifyContent: 'center',
          alignItems: 'center',
        },

        tabBarLabelStyle: {
          fontFamily: 'poppins-medium',
          fontSize: 10,
          lineHeight: 12,
          marginTop: 2,
          marginBottom: 0,
        },

        animation: 'shift',

        tabBarIcon: ({ color, focused }) => (
          <View
            style={{
              width: 24,
              height: 24,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {TAB_ICONS[route.name as keyof typeof TAB_ICONS](
              color,
              focused ? 22 : 20,
            )}
          </View>
        ),
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: t('home.title') }}
      />
      <Tab.Screen
        name="Schedule"
        component={BookingListScreen}
        options={{ tabBarLabel: t('booking.title') }}
      />
      <Tab.Screen
        name="History"
        component={HistoryListScreen}
        options={{ tabBarLabel: t('history.title') }}
      />
      <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{ tabBarLabel: t('payments.title') }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{ tabBarLabel: t('profile.title') }}
      />
    </Tab.Navigator>
  );
}