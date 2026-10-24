// src/theme/tokens/shadows.ts
//
// Very soft shadows only — never pure black. Shadow tint lives in the color
// palette (`colors.shadowTint`) so it can adapt to dark mode. Use these style
// objects verbatim on Cards / Elevated surfaces.

import { ViewStyle } from 'react-native';

export interface ShadowStyle {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

const makeShadow = (
  tint: string,
  opacity: number,
  radius: number,
  offsetY: number,
  elevation: number
): ShadowStyle => ({
  shadowColor: tint,
  shadowOffset: { width: 0, height: offsetY },
  shadowOpacity: opacity,
  shadowRadius: radius,
  elevation,
});

/** Builds a shadow set bound to a specific shadow tint (from the palette). */
export const makeShadows = (tint: string) => ({
  none: {} as ViewStyle,

  xs: makeShadow(tint, 0.06, 4, 1, 1),
  sm: makeShadow(tint, 0.08, 8, 2, 2),
  md: makeShadow(tint, 0.1, 14, 4, 3),
  lg: makeShadow(tint, 0.12, 22, 8, 6),
  xl: makeShadow(tint, 0.14, 32, 12, 10),

  // Convenience aliases
  card: makeShadow(tint, 0.08, 12, 3, 2),
  sheet: makeShadow(tint, 0.12, 24, 8, 6),
  floating: makeShadow(tint, 0.12, 18, 6, 5),
});

export type Shadows = ReturnType<typeof makeShadows>;

export default makeShadows;