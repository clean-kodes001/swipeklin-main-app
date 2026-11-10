// Cleaner/ui/LoadingOverlay.tsx
import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  View,
} from 'react-native';
import { useTheme } from '@theme';
import { Text } from './Text';

interface Props {
  visible?: boolean;
  /** Optional caption below the spinner */
  message?: string;
  /** Set false to block interaction; default true (small dialogs can be non-blocking) */
  blocking?: boolean;
}

/**
 * Small centered loading dialog with a translucent backdrop.
 * NOT a full-screen opaque cover — leaves the screen visible behind it.
 */
export const LoadingOverlay: React.FC<Props> = ({
  visible = true,
  message,
  blocking = true,
}) => {
  const { theme } = useTheme();
  if (!visible) return null;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <View
        style={[
          StyleSheet.absoluteFillObject,
          {
            alignItems: 'center',
            justifyContent: 'center',
            // Light blur-like dim; not opaque. Doesn't matter if backdrop
            // absorbs taps — `blocking` only affects whether taps pass through
            backgroundColor: theme.isDark
              ? 'rgba(0,0,0,0.45)'
              : 'rgba(15,17,21,0.25)',
          },
        ]}
        pointerEvents={blocking ? 'auto' : 'box-none'}
      >
        <View
          style={{
            minWidth: 120,
            paddingHorizontal: theme.spacing.xl,
            paddingVertical: theme.spacing.lg,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.spacing.sm,
            ...theme.shadows.md,
          }}
        >
          <ActivityIndicator size="large" color={theme.colors.primary} />
          {message ? (
            <Text variant="bodySmall" color="textSecondary" align="center">
              {message}
            </Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

export default LoadingOverlay;