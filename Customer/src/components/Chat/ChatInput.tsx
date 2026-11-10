// src/components/Chat/ChatInput.tsx
import React, { useRef, useState } from 'react';
import { View, TextInput, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  onSend: (text: string) => void;
  onImage?: () => void;
  /** Fires on every keystroke, throttled by the caller. Used to whisper 'typing'. */
  onTyping?: () => void;
  disabled?: boolean;
}

const ChatInput: React.FC<Props> = ({ onSend, onImage, onTyping, disabled }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing, typography } = theme as any;
  const insets = useSafeAreaInsets();

  const font = {
    regular: typography?.fontFamilyRegular ?? typography?.fontFamily ?? undefined,
  };

  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const canSend = text.trim().length > 0 && !disabled;

  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: spacing.md,
        paddingTop: spacing.sm,
        paddingBottom: Math.max(insets.bottom, spacing.sm),
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        gap: spacing.sm,
      }}
    >
      {onImage && (
        <TouchableOpacity
          onPress={onImage}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.surfaceMuted ?? `${colors.primary}0A`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="image" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      )}

      <View
        style={{
          flex: 1,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: focused ? colors.primary : colors.border,
          backgroundColor: colors.surfaceMuted ?? `${colors.primary}06`,
          paddingHorizontal: spacing.md,
          paddingVertical: Platform.OS === 'ios' ? 12 : 8,
          minHeight: 44,
          maxHeight: 120,
          justifyContent: 'center',
        }}
      >
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={(t) => {
            setText(t);
            // Reference app whispers 'typing' on each keystroke. Throttle is
            // the caller's job (see useChatSocket), not ours.
            onTyping?.();
          }}
          placeholder={t('chat.placeholder', { defaultValue: 'Message' })}
          placeholderTextColor={colors.textMuted}
          multiline
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            fontFamily: font.regular,
            fontSize: 16,
            lineHeight: 22,
            color: colors.textPrimary,
            paddingVertical: 0,
            maxHeight: 100,
            includeFontPadding: false,
            textAlignVertical: 'center',
          }}
        />
      </View>

      <TouchableOpacity
        onPress={send}
        disabled={!canSend}
        activeOpacity={0.85}
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: canSend ? colors.primary : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather
          name="arrow-up"
          size={22}
          color={canSend ? '#FFFFFF' : colors.textMuted}
        />
      </TouchableOpacity>
    </View>
  );
};

export default ChatInput;