// src/theme/tokens/colors.ts
//
// Semantic colour tokens only. Screens should NEVER hardcode a hex value —
// always read from useTheme().colors.<role>. Palettes below are the only
// place raw colours live.
//
// Shadows and borders in this design system are intentionally very light —
// nothing uses pure black. That rule is enforced via tokens here.

export type ColorRole =
  // brand
  | 'primary'
  | 'primaryMuted'
  | 'primarySoft'
  | 'primaryOn'
  // background / surfaces
  | 'background'
  | 'backgroundAlt'
  | 'surface'
  | 'surfaceMuted'
  | 'surfaceElevated'
  // text
  | 'textPrimary'
  | 'textSecondary'
  | 'textMuted'
  | 'textInverse'
  | 'textOnPrimary'
  // borders
  | 'border'
  | 'borderStrong'
  | 'borderSoft'
  // status
  | 'success'
  | 'successSoft'
  | 'danger'
  | 'dangerSoft'
  | 'warning'
  | 'warningSoft'
  | 'info'
  | 'infoSoft'
  // overlays / scrims
  | 'overlay'
  | 'scrim'
  // misc
  | 'divider'
  | 'disabled'
  | 'disabledText'
  | 'skeleton'
  | 'skeletonHighlight'
  // shadow tint (never pure black — near-black, near-transparent)
  | 'shadowTint';

export type ColorPalette = Record<ColorRole, string>;

export const lightColors: ColorPalette = {
  // ── brand ────────────────────────────────────────────────────────────────
  primary: '#5B4BE6',
  primaryMuted: '#7C6EF0',
  primarySoft: '#EEEBFF',
  primaryOn: '#FFFFFF',

  // ── backgrounds ─────────────────────────────────────────────────────────
  background: '#FFFFFF',
  backgroundAlt: '#F7F8FC',
  surface: '#FFFFFF',
  surfaceMuted: '#F2F3F8',
  surfaceElevated: '#FFFFFF',

  // ── text ────────────────────────────────────────────────────────────────
  textPrimary: '#1B1B22',
  textSecondary: '#5B5F6B',
  textMuted: '#9AA0AC',
  textInverse: '#FFFFFF',
  textOnPrimary: '#FFFFFF',

  // ── borders (very light) ────────────────────────────────────────────────
  border: '#ECEDF3',
  borderStrong: '#DDDFE8',
  borderSoft: '#F3F4F8',

  // ── status ──────────────────────────────────────────────────────────────
  success: '#1FA97A',
  successSoft: '#E7F7F0',
  danger: '#E2506B',
  dangerSoft: '#FDECEF',
  warning: '#D9A320',
  warningSoft: '#FDF6E3',
  info: '#3E7DDE',
  infoSoft: '#EAF2FE',

  // ── overlays ────────────────────────────────────────────────────────────
  overlay: 'rgba(27, 27, 34, 0.35)',
  scrim: 'rgba(27, 27, 34, 0.08)',

  // ── misc ────────────────────────────────────────────────────────────────
  divider: '#F0F1F6',
  disabled: '#E6E8EF',
  disabledText: '#AFB4C0',
  skeleton: '#EEF0F5',
  skeletonHighlight: '#F7F8FB',

  // ── shadow tint (near-black, low opacity) ──────────────────────────────
  shadowTint: 'rgba(27, 27, 34, 0.08)',
};

export const darkColors: ColorPalette = {
  // ── brand ────────────────────────────────────────────────────────────────
  primary: '#8A7CFF',
  primaryMuted: '#6E62E0',
  primarySoft: '#241F45',
  primaryOn: '#0E0F14',

  // ── backgrounds ─────────────────────────────────────────────────────────
  background: '#0F1116',
  backgroundAlt: '#14161D',
  surface: '#181B23',
  surfaceMuted: '#1F222C',
  surfaceElevated: '#1C1F28',

  // ── text ────────────────────────────────────────────────────────────────
  textPrimary: '#F2F3F7',
  textSecondary: '#B4B9C4',
  textMuted: '#7A808C',
  textInverse: '#0F1116',
  textOnPrimary: '#0F1116',

  // ── borders (very light for dark mode) ──────────────────────────────────
  border: '#262A34',
  borderStrong: '#343946',
  borderSoft: '#1E212A',

  // ── status ──────────────────────────────────────────────────────────────
  success: '#3FD19A',
  successSoft: '#16352A',
  danger: '#F4738A',
  dangerSoft: '#3A1E26',
  warning: '#F0C24B',
  warningSoft: '#3A2E12',
  info: '#6BA0F5',
  infoSoft: '#152238',

  // ── overlays ────────────────────────────────────────────────────────────
  overlay: 'rgba(6, 7, 10, 0.6)',
  scrim: 'rgba(6, 7, 10, 0.35)',

  // ── misc ────────────────────────────────────────────────────────────────
  divider: '#242832',
  disabled: '#2A2E3A',
  disabledText: '#5C6270',
  skeleton: '#1F222C',
  skeletonHighlight: '#262A34',

  // ── shadow tint ─────────────────────────────────────────────────────────
  shadowTint: 'rgba(0, 0, 0, 0.35)',
};

// Back-compat aliases some screens might reach for.
export const light = lightColors;
export const dark = darkColors;

export default { light: lightColors, dark: darkColors };