// src/theme/index.ts
//
// Public surface for the theme system. Import from here, not from tokens.

export { ThemeProvider, ThemeContext } from './ThemeProvider';
export { useTheme, useColors } from './useTheme';

export type {
  Theme,
  ThemeMode,
  ThemePreference,
  ThemeContextValue,
} from './types';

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
} from './tokens';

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
} from './tokens';