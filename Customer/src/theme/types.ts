// src/theme/types.ts

import { ColorPalette } from './tokens/colors';
import { Spacing } from './tokens/spacing';
import { Radius } from './tokens/radius';
import { TypeVariant, TypeStyle } from './tokens/typography';
import { Shadows } from './tokens/shadows';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = ThemeMode | 'system';

export interface Theme {
  mode: ThemeMode;
  colors: ColorPalette;
  spacing: Spacing;
  radius: Radius;
  typography: Record<TypeVariant, TypeStyle>;
  shadows: Shadows;
  /** Convenience: system font scaling helper */
  isDark: boolean;
}

export interface ThemeContextValue {
  theme: Theme;
  /** Current user preference: 'light' | 'dark' | 'system' */
  preference: ThemePreference;
  /** Resolved mode (system resolved to light/dark) */
  setPreference: (p: ThemePreference) => void;
  /** Toggle between light and dark (breaks 'system' if currently set) */
  toggleMode: () => void;
}