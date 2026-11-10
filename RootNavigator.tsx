// /RootNavigator.tsx
import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';

import CustomerRoot from './Customer/src/navigation/RootNavigator';
import CleanerRoot from './Cleaner/navigation/RootNavigator';
import CustomerAuthStack from './Customer/src/navigation/AuthStack';
import CleanerAuthStack from './Cleaner/navigation/AuthStack';
import RoleSelectScreen from './Auth/RoleSelectScreen';
import type { RootState } from './Customer/src/state/slices/rootReducer';

const Stack = createNativeStackNavigator<any>();

export type AppRole = 'customer' | 'cleaner' | null;

export function getRole(user: any): AppRole {
  if (!user) return null;
  if (user.role === 'cleaner' || Number(user.role_id) === 2) return 'cleaner';
  if (user.role === 'customer' || Number(user.role_id) === 1) return 'customer';
  console.warn('[🔍 getRole] unknown role', user.role, user.role_id);
  return null;
}

export default function RootNavigator() {
  const user = useSelector((s: RootState) => s.user?.user);
  const role = getRole(user);


  useEffect(()=>{
  console.log('[🔍 RootNavigator]', { hasUser: !!user, userId: user?.id, role });

  },[user])

  // ── Authed ──────────────────────────────────────────────────────
  if (role === 'cleaner') return <CleanerRoot key="cleaner-authed" />;
  if (role === 'customer') {
    return <CustomerRoot key="customer-authed" authed onAuthComplete={() => {}} />;
  }

  // ── Guest — both auth stacks are available at the root ──────────
  const CustomerAuth = () => <CustomerAuthStack onComplete={() => {}} />;
  const CleanerAuth = () => <CleanerAuthStack onAuthComplete={() => {}} />;

  return (
    <Stack.Navigator
      key="auth"
      screenOptions={{ headerShown: false, animation: 'fade' }}
    >
      <Stack.Screen name="Auth" component={CustomerAuth} />
      <Stack.Screen
        name="CleanerAuth"
        component={CleanerAuth}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="RoleSelect"
        component={RoleSelectScreen}
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
    </Stack.Navigator>
  );
}