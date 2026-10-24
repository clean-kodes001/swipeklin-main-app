// src/ui/AppBar.tsx
import React from 'react';
import { View, ViewStyle, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Text } from './Text';

export interface AppBarProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  centered?: boolean;
  /** Show a subtle bottom hairline separator */
  showDivider?: boolean;
  /** Renders title in primary color for emphasis (e.g. key screens) */
  emphasizeTitle?: boolean;
  /** Fixed at the top of the screen, above scroll content */
  fixed?: boolean;
  style?: ViewStyle;
}

export const AppBar: React.FC<AppBarProps> = ({
  title,
  subtitle,
  onBack,
  rightAction,
  centered = true,
  showDivider = false,
  emphasizeTitle = false,
  fixed = false,
  style,
}) => {
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const insets = useSafeAreaInsets();

  const content = (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          minHeight: 56,
          backgroundColor: colors.surface,
          borderBottomWidth: showDivider ? 1 : 0,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      {/* ── Left: Back button ────────────────────────────── */}
      <View style={{ width: 44, alignItems: 'flex-start' }}>
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.6}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.full ?? 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surfaceMuted ?? 'rgba(0,0,0,0.04)',
            }}
          >
            <Ionicons
              name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'}
              size={22}
              color={colors.textPrimary}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Center: Title + subtitle ─────────────────────── */}
      <View
        style={{
          flex: 1,
          alignItems: centered ? 'center' : 'flex-start',
          paddingHorizontal: spacing.sm,
        }}
      >
        {title && (
          <Text
            variant="h3"
            numberOfLines={1}
            style={{
              color: emphasizeTitle ? colors.primary : colors.textPrimary,
            }}
          >
            {title}
          </Text>
        )}
        {subtitle && (
          <Text
            variant="bodySmall"
            color="textSecondary"
            numberOfLines={1}
            style={{ marginTop: 2 }}
          >
            {subtitle}
          </Text>
        )}
      </View>

      {/* ── Right: Action slot ───────────────────────────── */}
      <View style={{ width: 44, alignItems: 'flex-end' }}>
        {rightAction}
      </View>
    </View>
  );

  if (!fixed) return content;

  return (
    <View
      style={[
        styles.fixed,
        {
          paddingTop: insets.top,
          backgroundColor: colors.surface,
        },
        style,
      ]}
    >
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  fixed: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    elevation: 100,
  },
});

export default AppBar;