// src/screens/chat/ChatInput.tsx
import React, { forwardRef } from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { useTheme } from '@theme';

export interface ChatInputProps extends TextInputProps {}

const ChatInput = forwardRef<TextInput, ChatInputProps>((props, ref) => {
  const { theme } = useTheme();
  const { colors } = theme;

  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.textMuted}
      multiline
      style={{
        flex: 1,
        fontFamily: 'poppins',
        fontSize: 14,
        lineHeight: 20,
        color: colors.textPrimary,
        paddingVertical: 0,
        maxHeight: 100,
        includeFontPadding: false,
      }}
      {...props}
    />
  );
});

ChatInput.displayName = 'ChatInput';
export default ChatInput;