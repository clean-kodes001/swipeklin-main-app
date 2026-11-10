// /theme/ThemeProvider.tsx
import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, ColorSchemeName } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  lightColors,
  darkColors,
  spacing,
  radius,
  typography,
  makeShadows,
} from '../Customer/src/theme/tokens';

import { fonts } from './fonts';

import type {
  Theme,
  ThemeContextValue,
  ThemeMode,
  ThemePreference,
  ColorPalette,
} from './types';

const KEY_PREFERENCE = 'app_theme_preference';
const KEY_MODE = 'app_theme_mode';

export const ThemeContext = createContext<ThemeContextValue | null>(null);

const resolveSystemMode = (scheme: ColorSchemeName): ThemeMode =>
  scheme === 'dark' ? 'dark' : 'light';

const buildPalette = (base: ColorPalette): ColorPalette & Record<string, any> =>
  ({
    ...base,
    brandPrimary: base.primary,
    brandSecondary: base.primaryMuted,
    brandPurple: base.primary,
    brandGreen: base.success,
    orangeDark: base.warning,
    orangeLight: base.warningSoft,
    fadedText: base.textMuted,
    grayText: base.textSecondary,
    iconGrey: base.textMuted,
    active: base.success,
    activeFaded: base.successSoft,
    inActive: base.textMuted,
    inActiveFaded: base.surfaceMuted,
    textBlack: base.textPrimary,
    borderColor: base.border,
    backdrop: base.overlay,
    secondary: base.primaryMuted,
    purple: base.primary,
    green: base.success,
    primaryDark: base.primaryMuted,
    tabBarBackground: base.surface,
    tabBarBorder: base.border,
    tabBarActive: base.primary,
    tabBarInactive: base.textMuted,
    onPrimary: base.textOnPrimary,
  } as any);

const buildTheme = (mode: ThemeMode): Theme => {
  const base = mode === 'dark' ? darkColors : lightColors;
  return {
    mode,
    isDark: mode === 'dark',
    colors: buildPalette(base) as ColorPalette,
    spacing,
    radius,
    typography,
    shadows: makeShadows(base.shadowTint),
    fonts,
  } as Theme;
};

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultPreference?: ThemePreference;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultPreference = 'system',
}) => {
  const [preference, setPreferenceState] =
    useState<ThemePreference>(defaultPreference);
  const [systemMode, setSystemMode] = useState<ThemeMode>(() =>
    resolveSystemMode(Appearance.getColorScheme()),
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    console.log('[🔍 ThemeProvider] hydration effect started');
    (async () => {
      try {
        const [savedPref, savedMode] = await Promise.all([
          AsyncStorage.getItem(KEY_PREFERENCE),
          AsyncStorage.getItem(KEY_MODE),
        ]);
        console.log('[🔍 ThemeProvider] AsyncStorage resolved', {
          savedPref,
          savedMode,
        });
        const candidate = savedPref ?? savedMode;
        if (
          !cancelled &&
          candidate &&
          ['light', 'dark', 'system'].includes(candidate)
        ) {
          setPreferenceState(candidate as ThemePreference);
        }
      } catch (e) {
        console.warn('[🔍 ThemeProvider] AsyncStorage error', e);
      } finally {
        if (!cancelled) {
          console.log('[🔍 ThemeProvider] setHydrated(true)');
          setHydrated(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemMode(resolveSystemMode(colorScheme));
    });
    return () => sub.remove();
  }, []);

  const persist = useCallback((next: ThemePreference) => {
    AsyncStorage.setItem(KEY_PREFERENCE, next).catch(() => {});
    AsyncStorage.setItem(KEY_MODE, next).catch(() => {});
  }, []);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      persist(next);
    },
    [persist],
  );

  const setMode = setPreference;

  const toggleMode = useCallback(() => {
    setPreferenceState((prev) => {
      const current: ThemeMode =
        prev === 'system' ? systemMode : (prev as ThemeMode);
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
      persist(next);
      return next;
    });
  }, [systemMode, persist]);

  const toggle = toggleMode;

  const effectiveMode: ThemeMode =
    preference === 'system' ? systemMode : preference;

  const theme = useMemo(() => buildTheme(effectiveMode), [effectiveMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      preference,
      setPreference,
      toggleMode,
      mode: preference,
      resolvedMode: effectiveMode,
      isDark: effectiveMode === 'dark',
      setMode,
      toggle,
    }),
    [
      theme,
      preference,
      setPreference,
      toggleMode,
      effectiveMode,
      setMode,
      toggle,
    ],
  );

  console.log('[🔍 ThemeProvider] render', { hydrated, effectiveMode });

  if (!hydrated) return null;

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export default ThemeProvider;