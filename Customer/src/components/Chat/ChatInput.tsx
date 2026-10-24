// src/components/Chat/ChatInput.tsx
import React, { useRef, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  onSend: (text: string) => void;
  onImage?: () => void;
}

const ChatInput: React.FC<Props> = ({ onSend, onImage }) => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();

  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const canSend = text.trim().length > 0;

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
        paddingBottom: Platform.OS === 'ios'
          ? Math.max(insets.bottom, spacing.sm)
          : spacing.sm,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        gap: spacing.sm,
        transform:[{translateY:-30}]
        
      }}
    >
      {onImage && (
        <TouchableOpacity
          onPress={onImage}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.surfaceMuted ?? `${colors.primary}0A`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Feather name="image" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      )}

      <View
        style={{
          flex: 1,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: focused ? colors.primary : colors.border,
          backgroundColor: colors.surfaceMuted ?? `${colors.primary}06`,
          paddingHorizontal: spacing.md,
          paddingVertical: Platform.OS === 'ios' ? 10 : 6,
          maxHeight: 120,
          
        }}
      >
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={setText}
          placeholder={t('chat.placeholder')}
          placeholderTextColor={colors.textMuted}
          multiline
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            fontFamily: 'poppins',
            fontSize: 14,
            lineHeight: 20,
            color: colors.textPrimary,
            paddingVertical: 0,
            maxHeight: 100,
            includeFontPadding: false,
          }}
        />
      </View>

      <TouchableOpacity
        onPress={send}
        disabled={!canSend}
        activeOpacity={0.85}
        style={{
          width: 42,
          height: 42,
          borderRadius: 21,
          backgroundColor: canSend ? colors.primary : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather
          name="arrow-up"
          size={20}
          color={canSend ? '#FFFFFF' : colors.textMuted}
        />
      </TouchableOpacity>
    </View>
  );
};

export default ChatInput;