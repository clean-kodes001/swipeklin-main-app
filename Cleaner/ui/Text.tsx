// Cleaner/ui/Text.tsx
import React from 'react';
import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { useTheme } from '@theme';

type Variant = 'h1' | 'h2' | 'h3' | 'body' | 'bodySmall' | 'label' | 'caption';

type ColorKey =
  | 'textPrimary'
  | 'textSecondary'
  | 'textMuted'
  | 'textInverse'
  | 'primary'
  | 'primaryDark'
  | 'danger'
  | 'success'
  | 'warning'
  | 'secondary';

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';

interface Props extends TextProps {
  variant?: Variant;
  color?: ColorKey;
  align?: 'left' | 'center' | 'right';
  weight?: Weight;
  /** Kept for backwards compat with the old Text API */
  center?: boolean;
  /** Kept for backwards compat — bypassed in favour of `variant` */
  bold?: boolean;
  semibold?: boolean;
  medium?: boolean;
  light?: boolean;
  /** Kept for backwards compat — passed through to style */
  fontType?: 'roboto' | 'poppins' | 'inter';
}

export const Text: React.FC<Props> = ({
  variant = 'body',
  color = 'textPrimary',
  align,
  weight,
  center,
  bold,
  semibold,
  medium,
  style,
  children,
  ...rest
}) => {
  const { theme } = useTheme();
  const base = theme.typography[variant];

  // Resolve weight: explicit > legacy flags > variant default
  const resolvedWeight: Weight =
    weight ??
    (bold ? 'bold' : semibold ? 'semibold' : medium ? 'medium' : base.fontWeight === '700' ? 'bold' : base.fontWeight === '600' ? 'semibold' : base.fontWeight === '500' ? 'medium' : 'regular');

  const family = theme.fonts[resolvedWeight];
  const resolvedAlign = align ?? (center ? 'center' : 'left');

  const merged: TextStyle = {
    fontSize: base.fontSize,
    lineHeight: base.lineHeight,
    fontFamily: family,
    color: theme.colors[color],
    textAlign: resolvedAlign,
  };

  return (
    <RNText {...rest} style={[merged, style]}>
      {children}
    </RNText>
  );
};

export default Text;