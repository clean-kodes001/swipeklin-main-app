// src/theme/tokens.ts
import { TextStyle } from 'react-native';

export type ColorPalette = {
  primary: string;
  primarySoft: string;
  primaryDark: string;
  secondary: string;
  purple: string;
  green: string;

  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;

  background: string;
  surface: string;
  surfaceMuted: string;
  surfaceElevated: string;
  divider: string;
  border: string;
  borderStrong: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  backdrop: string;

  // Legacy aliases — components still reference these names, so keep them
  brandPrimary: string;
  brandSecondary: string;
  brandPurple: string;
  brandGreen: string;
  orangeDark: string;
  orangeLight: string;
  fadedText: string;
  grayText: string;
  iconGrey: string;
  active: string;
  activeFaded: string;
  inActive: string;
  inActiveFaded: string;
  textBlack: string;
  borderColor: string;

  tabBarBackground: string;
  tabBarBorder: string;
  tabBarActive: string;
  tabBarInactive: string;
};

// ── LIGHT (Apple-ish neutral, purple primary) ─────────────────────
export const lightPalette: ColorPalette = {
  primary: '#9D60AA',
  primarySoft: '#F3EAF6',
  primaryDark: '#7A4786',
  secondary: '#ECA44C',
  purple: '#9D60AA',
  green: '#A9D36A',

  success: '#0CBC87',
  successSoft: '#E6F8F2',
  warning: '#ECA44C',
  warningSoft: '#FDF3E4',
  danger: '#D6293E',
  dangerSoft: '#FCE8EA',
  info: '#9D60AA',
  infoSoft: '#F3EAF6',

  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F7F8FA',
  surfaceElevated: '#FFFFFF',
  divider: '#EDEFF3',
  border: '#E4E7EC',
  borderStrong: '#D0D5DD',

  textPrimary: '#0F1115',
  textSecondary: '#3A3F47',
  textMuted: '#7A8391',
  textInverse: '#FFFFFF',

  backdrop: 'rgba(15,17,21,0.35)',

  brandPrimary: '#9D60AA',
  brandSecondary: '#ECA44C',
  brandPurple: '#9D60AA',
  brandGreen: '#A9D36A',
  orangeDark: '#D9701A',
  orangeLight: '#FD7E14',
  fadedText: '#C9A7D1',       // softened purple, was #A8A1EC
  grayText: '#747579',
  iconGrey: '#6D6E6C',
  active: '#0CBC87',
  activeFaded: '#CDF7EB',
  inActive: '#0F0B2D',
  inActiveFaded: '#F4F3F9',
  textBlack: '#333333',
  borderColor: '#D7D8DB',

  tabBarBackground: '#FFFFFF',
  tabBarBorder: '#E4E7EC',
  tabBarActive: '#9D60AA',
  tabBarInactive: '#7A8391',
};

// ── DARK (near-black surfaces, purple accent) ────────────────────
export const darkPalette: ColorPalette = {
  primary: '#5B4BE6',
  primarySoft: '#EEEBFF',
  primaryDark: '#D0AADF',
  secondary: '#E0B478',
  purple: '#B98ECB',
  green: '#B6D980',

  success: '#2AD4A2',
  successSoft: '#0F2A22',
  warning: '#E0B478',
  warningSoft: '#2A2114',
  danger: '#F26A7C',
  dangerSoft: '#2E1116',
  info: '#B98ECB',
  infoSoft: '#2A1E33',

  background: '#0B0C0F',
  surface: '#14161A',
  surfaceMuted: '#1B1E23',
  surfaceElevated: '#1F232A',
  divider: '#262A31',
  border: '#2B3038',
  borderStrong: '#3A404A',

  textPrimary: '#F4F6F9',
  textSecondary: '#C4CAD3',
  textMuted: '#8A94A2',
  textInverse: '#0B0C0F',

  backdrop: 'rgba(0,0,0,0.55)',

  brandPrimary: '#B98ECB',
  brandSecondary: '#E0B478',
  brandPurple: '#B98ECB',
  brandGreen: '#B6D980',
  orangeDark: '#E0B478',
  orangeLight: '#F2C48A',
  fadedText: '#B98ECB',
  grayText: '#8A94A2',
  iconGrey: '#8A94A2',
  active: '#2AD4A2',
  activeFaded: '#0F2A22',
  inActive: '#8A94A2',
  inActiveFaded: '#1B1E23',
  textBlack: '#F4F6F9',
  borderColor: '#2B3038',

  tabBarBackground: '#14161A',
  tabBarBorder: '#262A31',
  tabBarActive: '#B98ECB',
  tabBarInactive: '#8A94A2',
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
};

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const typography: Record<
  'h1' | 'h2' | 'h3' | 'body' | 'bodySmall' | 'label' | 'caption',
  TextStyle
> = {
  h1:        { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  h2:        { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  h3:        { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body:      { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodySmall: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  label:     { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption:   { fontSize: 12, lineHeight: 16, fontWeight: '400' },
};

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
};

// Shadows — barely-there Apple style.
export const shadows = {
  none: {},
  xs: {
    shadowColor: '#0F1115',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#0F1115',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F1115',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  sheet: {
    shadowColor: '#0F1115',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 16,
  },
};

export const darkShadows = {
  ...shadows,
  xs: { ...shadows.xs, shadowOpacity: 0, elevation: 0 },
  sm: { ...shadows.sm, shadowOpacity: 0, elevation: 0 },
  md: { ...shadows.md, shadowOpacity: 0, elevation: 0 },
  sheet: { ...shadows.sheet, shadowOpacity: 0, elevation: 0 },
};

export const makeTheme = (mode: 'light' | 'dark') => ({
  mode,
  colors: mode === 'dark' ? darkPalette : lightPalette,
  spacing,
  radius,
  typography,
  fonts,
  shadows: mode === 'dark' ? darkShadows : shadows,
  isDark: mode === 'dark',
});

export type Theme = ReturnType<typeof makeTheme>;