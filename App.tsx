// App.tsx
import React, { useEffect, useState } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { Provider, useSelector } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Poppins_100Thin,
  Poppins_200ExtraLight,
  Poppins_300Light,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  Poppins_900Black,
} from '@expo-google-fonts/poppins';

import { ThemeProvider, useTheme } from './Customer/src/theme';
import { initI18n } from './Customer/src/i18n';
import { store } from './Customer/src/state/store';
import type { RootState } from './Customer/src/state/store';
import RootNavigator from './Customer/src/navigation/RootNavigator';

import CleanerApp from './Cleaner/src/App';

export type { RootStackParamList } from './Customer/src/navigation/types';

function AuthGate({
  authed,
  onAuthComplete,
}: {
  authed: boolean;
  onAuthComplete: () => void;
}) {
  const user = useSelector((s: RootState) => s.user.user);
/*
  // Cleaner takes over the entire tree once a cleaner is logged in.
  if (user?.role === 'cleaner' || user?.account_type === 'cleaner') {
    return <CleanerApp />;
  }

  */

  // Default: Customer (auth + onboarding + dashboard)
  return <RootNavigator authed={authed} onAuthComplete={onAuthComplete} />;
}

function AppInner() {
  const { theme } = useTheme();
  const [authed, setAuthed] = useState(false);

  const navTheme = {
    ...(theme.isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.isDark ? DarkTheme : DefaultTheme).colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.textPrimary,
      border: theme.colors.border,
      notification: theme.colors.danger,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <AuthGate authed={authed} onAuthComplete={() => setAuthed(true)} />
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    'poppins-thin': Poppins_100Thin,
    'poppins-extralight': Poppins_200ExtraLight,
    'poppins-light': Poppins_300Light,
    poppins: Poppins_400Regular,
    'poppins-medium': Poppins_500Medium,
    'poppins-semibold': Poppins_600SemiBold,
    'poppins-bold': Poppins_600SemiBold,
    'poppins-extrabold': Poppins_600SemiBold,
    'poppins-black': Poppins_900Black,
  });
  const [i18nReady, setI18nReady] = useState(false);

  useEffect(() => {
    initI18n().finally(() => setI18nReady(true));
  }, []);

  if (!fontsLoaded || !i18nReady) return null;

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppInner />
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}