// Cleaner/theme/ThemeProvider.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { makeTheme, Theme } from './tokens';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'app_theme_mode';

type Ctx = {
  theme: Theme;
  mode: ThemeMode;
  resolvedMode: 'light' | 'dark';
  isDark: boolean;
  setMode: (m: ThemeMode) => void;
  toggle: () => void;
};

export const ThemeContext = createContext<Ctx | null>(null);

const resolve = (
  mode: ThemeMode,
  system: 'light' | 'dark' | null | undefined
): 'light' | 'dark' => {
  if (mode === 'system') return system === 'dark' ? 'dark' : 'light';
  return mode;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted choice
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (raw === 'light' || raw === 'dark' || raw === 'system') {
          setModeState(raw);
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
    // Keep native chrome (alerts, keyboards, scroll indicators) aligned
    try {
      Appearance.setColorScheme(next === 'system' ? (null as any) : next);
    } catch {}
  }, []);

  const toggle = useCallback(() => {
    setMode(mode === 'dark' ? 'light' : mode === 'light' ? 'system' : 'dark');
  }, [mode, setMode]);

  const resolvedMode = resolve(mode, systemScheme);
  const theme = useMemo(() => makeTheme(resolvedMode), [resolvedMode]);

  const value = useMemo<Ctx>(
    () => ({
      theme,
      mode,
      resolvedMode,
      isDark: resolvedMode === 'dark',
      setMode,
      toggle,
    }),
    [theme, mode, resolvedMode, setMode, toggle]
  );

  // Don't flash wrong theme on very first frame after hydration kicks in
  if (!hydrated) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useThemeContext = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
};