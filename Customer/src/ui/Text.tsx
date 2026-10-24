// src/ui/Text.tsx
import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import type { ColorRole, TypeVariant } from '../theme';

export type TextColor = ColorRole;

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: TextColor;
  align?: 'left' | 'center' | 'right';
  children: React.ReactNode;
}

export const Text: React.FC<TextProps> = ({
  variant = 'body',
  color = 'textPrimary',
  align,
  style,
  children,
  ...rest
}) => {
  const { theme } = useTheme();
  const t = theme.typography[variant];
  return (
    <RNText
      {...rest}
      style={[
        {
          fontFamily: t.fontFamily,
          fontSize: t.fontSize,
          lineHeight: t.lineHeight,
          letterSpacing: t.letterSpacing,
          color: theme.colors[color],
          textAlign: align,
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
};

export default Text;