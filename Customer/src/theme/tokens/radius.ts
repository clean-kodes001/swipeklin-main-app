// src/theme/tokens/radius.ts

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
  circle: 9999,
} as const;

export type Radius = typeof radius;
export type RadiusKey = keyof Radius;

export default radius;