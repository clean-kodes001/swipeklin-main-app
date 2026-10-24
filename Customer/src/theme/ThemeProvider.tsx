// src/theme/ThemeProvider.tsx
//
// Wraps the app; resolves the effective mode (system or explicit), persists
// the user's preference to AsyncStorage, and exposes theme via context.

import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, ColorSchemeName } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { lightColors, darkColors } from './tokens/colors';
import spacing from './tokens/spacing';
import radius from './tokens/radius';
import typography from './tokens/typography';
import { makeShadows } from './tokens/shadows';
import type {
  Theme,
  ThemeContextValue,
  ThemeMode,
  ThemePreference,
} from './types';

const STORAGE_KEY = 'app_theme_preference';

export const ThemeContext = createContext<ThemeContextValue | null>(null);

const buildTheme = (mode: ThemeMode): Theme => {
  const colors = mode === 'dark' ? darkColors : lightColors;
  return {
    mode,
    isDark: mode === 'dark',
    colors,
    spacing,
    radius,
    typography,
    shadows: makeShadows(colors.shadowTint),
  };
};

const resolveSystemMode = (scheme: ColorSchemeName): ThemeMode =>
  scheme === 'dark' ? 'dark' : 'light';

interface ThemeProviderProps {
  children: React.ReactNode;
  /** Optional default preference before AsyncStorage is read. Defaults to 'system'. */
  defaultPreference?: ThemePreference;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultPreference = 'system',
}) => {
  const [preference, setPreferenceState] =
    useState<ThemePreference>(defaultPreference);
  const [systemMode, setSystemMode] = useState<ThemeMode>(() =>
    resolveSystemMode(Appearance.getColorScheme())
  );
  const [hydrated, setHydrated] = useState(false);

  // Load persisted preference once on mount.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = (await AsyncStorage.getItem(STORAGE_KEY)) as
          | ThemePreference
          | null;
        if (!cancelled && saved && ['light', 'dark', 'system'].includes(saved)) {
          setPreferenceState(saved);
        }
      } catch {
        // ignore — fall back to default
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen to system scheme changes.
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemMode(resolveSystemMode(colorScheme));
    });
    return () => sub.remove();
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const toggleMode = useCallback(() => {
    setPreferenceState((prev) => {
      const current: ThemeMode =
        prev === 'system' ? systemMode : (prev as ThemeMode);
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, [systemMode]);

  const effectiveMode: ThemeMode =
    preference === 'system' ? systemMode : preference;

  const theme = useMemo(() => buildTheme(effectiveMode), [effectiveMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      preference,
      setPreference,
      toggleMode,
    }),
    [theme, preference, setPreference, toggleMode]
  );

  // Render nothing until persisted preference is known — prevents a light→dark
  // flash on cold start. Comment out if you prefer instant first paint.
  if (!hydrated) return null;

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export default ThemeProvider;