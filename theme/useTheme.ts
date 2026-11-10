// /theme/useTheme.ts
import { useContext } from 'react';
import { ThemeContext } from './ThemeProvider';
import type { ThemeContextValue } from './types';

import {
  lightColors,
  spacing,
  radius,
  typography,
  makeShadows,
} from '../Customer/src/theme/tokens';
import { fonts } from './fonts';

const FALLBACK_THEME: ThemeContextValue = {
  theme: {
    mode: 'light',
    isDark: false,
    colors: lightColors,
    spacing,
    radius,
    typography,
    shadows: makeShadows(lightColors.shadowTint),
    fonts,
  } as any,
  preference: 'light',
  setPreference: () => {},
  toggleMode: () => {},
  mode: 'light',
  resolvedMode: 'light',
  isDark: false,
  setMode: () => {},
  toggle: () => {},
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    console.warn(
      '\n⚠️ useTheme() OUTSIDE <ThemeProvider> — using fallback.\n' +
        'First caller below "useTheme" is the offender:\n' +
        (new Error().stack ?? '(no stack)') +
        '\n',
    );
    return FALLBACK_THEME;
  }
  return ctx;
};

export const useColors = () => useTheme().theme.colors;

export default useTheme;