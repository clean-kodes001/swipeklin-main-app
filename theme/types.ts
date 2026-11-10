// /theme/types.ts
import type {
  ColorPalette,
  Spacing,
  Radius,
  TypeVariant,
  TypeStyle,
  Shadows,
} from '../Customer/src/theme/tokens';

// ✅ Re-export so consumers can import these types from './types'
export type {
  ColorPalette,
  Spacing,
  Radius,
  TypeVariant,
  TypeStyle,
  Shadows,
};

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = ThemeMode | 'system';

export interface Theme {
  mode: ThemeMode;
  isDark: boolean;
  colors: ColorPalette;
  spacing: Spacing;
  radius: Radius;
  typography: Record<TypeVariant, TypeStyle>;
  shadows: Shadows;
  /** Cleaner-only — added for cleaner components */
  fonts: {
    regular: string;
    medium: string;
    semibold: string;
    bold: string;
  };
}

export interface ThemeContextValue {
  theme: Theme;

  // ── Customer API ─────────────────────────────────────────────
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  toggleMode: () => void;

  // ── Cleaner API ──────────────────────────────────────────────
  mode: ThemePreference;
  resolvedMode: 'light' | 'dark';
  isDark: boolean;
  setMode: (m: ThemePreference) => void;
  toggle: () => void;
}