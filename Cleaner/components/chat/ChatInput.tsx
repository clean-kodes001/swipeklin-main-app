// Cleaner/components/chat/ChatInput.tsx
import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Entypo } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@theme';

interface Props {
  value: string;
  handleEnterClicked?: (e: any) => void;
  onChange?: (e: any) => void;
  onChangeText?: (t: string) => void;
  attachmentPressed?: () => void;
}

const ChatInput: React.FC<Props> = ({
  value,
  handleEnterClicked,
  onChange,
  onChangeText,
  attachmentPressed,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  return (
    <View
      style={{
        borderRadius: 26,
        paddingHorizontal: 20,
        width: '85%',
        backgroundColor: theme.colors.surface,
        height: 55,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
    >
      <TextInput
        onSubmitEditing={handleEnterClicked}
        underlineColorAndroid="transparent"
        placeholder={t('chat.input_placeholder')}
        placeholderTextColor={theme.colors.textMuted}
        value={value}
        onChange={onChange}
        onChangeText={onChangeText}
        style={{
          flex: 1,
          color: theme.colors.textPrimary,
          fontSize: 13,
          lineHeight: 17,
          marginTop:9,
          fontFamily: theme.fonts.medium,
        }}
      />
      <Pressable onPress={attachmentPressed}>
        <Entypo name="attachment" size={16} color={theme.colors.primary} />
      </Pressable>
    </View>
  );
};

export default ChatInput;