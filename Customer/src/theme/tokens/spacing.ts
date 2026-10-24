// src/theme/tokens/spacing.ts
//
// 4-pt base scale. Screens should use spacing.md not "12".

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 56,
} as const;

export type Spacing = typeof spacing;
export type SpacingKey = keyof Spacing;

export default spacing;