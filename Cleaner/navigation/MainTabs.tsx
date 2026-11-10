// Cleaner/navigation/MainTabs.tsx
import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import {
  Octicons,
  MaterialIcons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';

import { useTheme } from '@theme';
import { Text } from '../ui';
import type { MainTabsParamList } from './types';

import HomeScreen from '../screens/Dashboard/Home';
import ActiveCleanScreen from '../screens/Dashboard/ActiveCleanWrapper';
import HistoryScreen from '../screens/History/History';
import PaymentsScreen from '../screens/Dashboard/Payment/Payments';
import ProfileScreen from '../screens/Profile/ProfileScreen';

const Tab = createBottomTabNavigator<MainTabsParamList>();

export const MainTabs: React.FC = () => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const messageCount = useSelector((s: any) => s.user?.messageCount ?? 0);
  const hasActiveJob = !!useSelector((s: any) => s.user?.acceptedCleanRequest);

  const tabBarHeight = 60 + insets.bottom;

  // Small reusable active-pill background — inline so we don't add components.
  const activePill = (focused: boolean) => ({
    width: 44,
    height: 30,
    borderRadius: 10,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: focused ? theme.colors.primarySoft : 'transparent',
  });

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: theme.colors.tabBarActive,
        tabBarInactiveTintColor: theme.colors.tabBarInactive,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBarBackground,
          borderTopWidth: 0,
          height: tabBarHeight,
          paddingTop: 8,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          elevation: 12,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -2 },
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: theme.fonts.medium,
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: t('dashboard.tab_home'),
          tabBarIcon: ({ color, focused }) => (
            <View style={activePill(focused)}>
              <Octicons name="home" size={20} color={color} />
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="ActiveClean"
        component={ActiveCleanScreen}
        options={{
          tabBarLabel: t('dashboard.tab_active_clean'),
          tabBarIcon: ({ color, focused }) => (
            <View style={{ position: 'relative' }}>
              <View style={activePill(focused)}>
                <MaterialIcons
                  name="notifications-active"
                  size={22}
                  color={color}
                />
              </View>
              {hasActiveJob ? (
                <View
                  style={{
                    position: 'absolute',
                    top: 1,
                    right: 6,
                    width: 9,
                    height: 9,
                    borderRadius: 5,
                    backgroundColor: theme.colors.success,
                    borderWidth: 1.5,
                    borderColor: theme.colors.tabBarBackground,
                  }}
                />
              ) : null}
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarLabel: t('dashboard.tab_history'),
          tabBarIcon: ({ color, focused }) => (
            <View style={activePill(focused)}>
              <MaterialCommunityIcons name="history" size={22} color={color} />
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{
          tabBarLabel: t('dashboard.tab_payments'),
          tabBarIcon: ({ color, focused }) => (
            <View style={activePill(focused)}>
              <Octicons name="graph" size={20} color={color} />
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: t('dashboard.tab_profile'),
          tabBarIcon: ({ color, focused }) => (
            <View style={{ position: 'relative' }}>
              <View style={activePill(focused)}>
                <Octicons name="person" size={20} color={color} />
              </View>
              {messageCount > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -1,
                    right: 4,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    paddingHorizontal: 4,
                    backgroundColor: theme.colors.danger,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1.5,
                    borderColor: theme.colors.tabBarBackground,
                  }}
                >
                  <Text
                    variant="caption"
                    weight="bold"
                    style={{ color: '#FFFFFF', fontSize: 9, lineHeight: 11 }}
                  >
                    {messageCount > 9 ? '9+' : messageCount}
                  </Text>
                </View>
              ) : null}
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabs;