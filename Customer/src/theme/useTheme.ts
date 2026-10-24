// src/theme/useTheme.ts

import { useContext } from 'react';
import { ThemeContext } from './ThemeProvider';
import type { ThemeContextValue } from './types';

/**
 * Primary hook — returns the full theme plus mode helpers.
 *
 *   const { theme, preference, setPreference, toggleMode } = useTheme();
 *   const { colors, spacing, typography, shadows, radius } = theme;
 */
export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error(
      'useTheme() must be called inside <ThemeProvider>. Check App.tsx.'
    );
  }
  return ctx;
};

/**
 * Convenience hook for components that only care about colours.
 *
 *   const c = useColors();
 *   <View style={{ backgroundColor: c.surface, borderColor: c.border }} />
 */
export const useColors = () => useTheme().theme.colors;

export default useTheme;