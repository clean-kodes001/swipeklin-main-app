// src/ui/Modal.tsx
import React from 'react';
import {
  Modal as RNModal,
  ModalProps as RNModalProps,
  Pressable,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';

export interface ModalProps extends Omit<RNModalProps, 'transparent'> {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  variant?: 'center' | 'sheet';
  contentStyle?: ViewStyle;
  dismissOnBackdrop?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  visible,
  onClose,
  children,
  variant = 'center',
  contentStyle,
  dismissOnBackdrop = true,
  ...rest
}) => {
  const { theme } = useTheme();
  const { colors, radius, spacing, shadows } = theme;

  const isSheet = variant === 'sheet';

  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose} {...rest}>
      <Pressable
        onPress={dismissOnBackdrop ? onClose : undefined}
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          justifyContent: isSheet ? 'flex-end' : 'center',
          alignItems: isSheet ? 'stretch' : 'center',
          paddingHorizontal: isSheet ? 0 : spacing.lg,
        }}
      >
        <Pressable
          onPress={() => {}}
          style={[
            {
              backgroundColor: colors.surface,
              borderRadius: isSheet ? 0 : radius.xl,
              borderTopLeftRadius: isSheet ? radius.xl : undefined,
              borderTopRightRadius: isSheet ? radius.xl : undefined,
              padding: spacing.xl,
              width: isSheet ? '100%' : '100%',
              maxWidth: isSheet ? undefined : 480,
            },
            shadows.lg,
            contentStyle,
          ]}
        >
          {children}
        </Pressable>
      </Pressable>
    </RNModal>
  );
};

export default Modal;