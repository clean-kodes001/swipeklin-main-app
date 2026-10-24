// src/App.tsx (Cleaner's App wrapper — not shown earlier, but here's where it goes)
import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { useTheme } from '@theme';
import { useGlobalCleanSocket } from './hooks/useGlobalCleanSocket';
import MainStack from './navigation/MainStack';

export default function CleanerApp() {
  const { theme } = useTheme();
  useGlobalCleanSocket(); // ← fires once, lives for the whole session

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
      <MainStack />
  );
}