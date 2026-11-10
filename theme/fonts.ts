// /theme/fonts.ts
// ────────────────────────────────────────────────────────────────────────
// Fonts are their own module so that both `index.ts` and `ThemeProvider.tsx`
// can import them without importing EACH OTHER.
// ────────────────────────────────────────────────────────────────────────
export const fonts = {
  regular: 'poppins-regular',
  medium: 'poppins-medium',
  semibold: 'poppins-semibold',
  bold: 'poppins-b',
} as const;

export type Fonts = typeof fonts;