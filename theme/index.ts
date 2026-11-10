// /theme/index.ts
// ────────────────────────────────────────────────────────────────────────
// Public surface of the theme system. Import from here, not from tokens.
// ────────────────────────────────────────────────────────────────────────

// ── Tokens: single source of truth ─────────────────────────────────────
export {
  lightColors,
  darkColors,
  light,
  dark,
  spacing,
  radius,
  typography,
  fontFamily,
  makeShadows,
} from '../Customer/src/theme/tokens';

export type {
  ColorPalette,
  ColorRole,
  Spacing,
  SpacingKey,
  Radius,
  RadiusKey,
  TypeVariant,
  TypeStyle,
  Shadows,
  ShadowStyle,
} from '../Customer/src/theme/tokens';

// ── Fonts (own module — breaks the circular import) ────────────────────
export { fonts } from './fonts';
export type { Fonts } from './fonts';

// ── Provider + hook ────────────────────────────────────────────────────
export { ThemeProvider } from './ThemeProvider';
export { useTheme, useColors } from './useTheme';
export type {
  Theme,
  ThemeMode,
  ThemePreference,
  ThemeContextValue,
} from './types';