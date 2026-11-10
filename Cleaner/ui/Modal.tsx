// Cleaner/ui/Modal.tsx
import React from 'react';
import {
  Modal as RNModal,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@theme';

type Variant = 'sheet' | 'center';

interface Props {
  visible: boolean;
  onClose: () => void;
  variant?: Variant;
  children: React.ReactNode;
  /** Tapping backdrop dismisses — default true */
  dismissible?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  statusBarTranslucent?: boolean;
}

export const Modal: React.FC<Props> = ({
  visible,
  onClose,
  variant = 'sheet',
  children,
  dismissible = true,
  containerStyle,
  statusBarTranslucent = true,
}) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  if (!visible) return null;

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={statusBarTranslucent}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1 }}>
        <Pressable
          onPress={dismissible ? onClose : undefined}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.colors.backdrop },
          ]}
        />

        {variant === 'sheet' ? (
          <View
            style={[
              {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: theme.colors.surface,
                borderTopLeftRadius: theme.radius.xl,
                borderTopRightRadius: theme.radius.xl,
                paddingTop: theme.spacing.sm,
                paddingBottom: Math.max(insets.bottom, theme.spacing.lg),
                paddingHorizontal: theme.spacing.lg,
                maxHeight: '90%',
                ...theme.shadows.sheet,
              },
              containerStyle,
            ]}
          >
            <View
              style={{
                alignSelf: 'center',
                width: 44,
                height: 5,
                borderRadius: 2.5,
                backgroundColor: theme.colors.borderStrong,
                marginBottom: theme.spacing.md,
              }}
            />
            {children}
          </View>
        ) : (
          <View
            pointerEvents="box-none"
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: theme.spacing.lg,
            }}
          >
            <View
              style={[
                {
                  width: '100%',
                  maxWidth: 420,
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radius.lg,
                  padding: theme.spacing.xl,
                  ...theme.shadows.md,
                },
                containerStyle,
              ]}
            >
              {children}
            </View>
          </View>
        )}
      </View>
    </RNModal>
  );
};

export default Modal;