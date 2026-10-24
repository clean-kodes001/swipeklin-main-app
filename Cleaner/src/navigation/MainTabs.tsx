// src/navigation/MainTabs.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MaterialCommunityIcons,
  Octicons,
  Ionicons,
} from '@expo/vector-icons';
import { useSelector } from 'react-redux';

import { useTheme } from '@theme';
import { useAppTranslation } from '../i18n';
import type { RootState } from '../state/store';
import type { TabParamList } from './types';

import HomeScreen from '../screens/dashboard/Home';
import ActiveCleanWrapper from '../screens/dashboard/ActiveCleanWrapper';
import HistoryScreen from '../screens/history/History';
import PaymentsScreen from '../screens/dashboard/payments/Payments';
import ProfileStack from './ProfileStack';

const Tab = createBottomTabNavigator<TabParamList>();

export default function MainTabs() {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();

  const messageCount = useSelector((s: RootState) => s.user.messageCount);
  const acceptedClean = useSelector((s: RootState) => s.user.acceptedCleanRequest);
  const isJobActive =
    !!acceptedClean && [1, 3, 4].includes(acceptedClean.status as number);

  const iconFor = (
    routeName: keyof TabParamList,
    color: string,
    focused: boolean,
  ) => {
    const size = focused ? 22 : 20;
    switch (routeName) {
      case 'Home':
        return <Octicons name="home" size={size} color={color} />;
      case 'ActiveClean':
        return <MaterialCommunityIcons name="broom" size={size} color={color} />;
      case 'History':
        return <MaterialCommunityIcons name="history" size={size} color={color} />;
      case 'Payments':
        return <MaterialCommunityIcons name="finance" size={size} color={color} />;
      case 'Profile':
        return <Ionicons name="person" size={size} color={color} />;
      default:
        return null;
    }
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: spacing.sm,
          paddingBottom: insets.bottom + 6,
          paddingHorizontal: 8,
          elevation: 0,
          shadowOpacity: 0,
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
        },
        tabBarIcon: ({ color, focused }) => (
          <View
            style={{
              width: 24,
              height: 24,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {iconFor(route.name, color, focused)}
          </View>
        ),
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: t('dashboard.tab_home', { defaultValue: 'Home' }) }}
      />
      <Tab.Screen
        name="ActiveClean"
        component={ActiveCleanWrapper}
        options={{
          tabBarLabel: t('dashboard.tab_active_clean', { defaultValue: 'Active' }),
          tabBarBadge:
            isJobActive && messageCount > 0 ? messageCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.danger,
            color: colors.textOnPrimary,
            fontSize: 10,
            minWidth: 18,
            height: 18,
            lineHeight: 16,
          },
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ tabBarLabel: t('dashboard.tab_history', { defaultValue: 'History' }) }}
      />
      <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{ tabBarLabel: t('dashboard.tab_payments', { defaultValue: 'Payments' }) }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{ tabBarLabel: t('dashboard.tab_profile', { defaultValue: 'Profile' }) }}
      />
    </Tab.Navigator>
  );
}