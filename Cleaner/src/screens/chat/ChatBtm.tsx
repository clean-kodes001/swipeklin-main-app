// src/screens/chat/ChatBtm.tsx
import React, { useRef, useState } from 'react';
import { View, TouchableOpacity, Alert, Keyboard, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import ChatInput from './ChatInput';

interface Props {
  onSendText: (text: string) => void;
  onSendImage: (asset: { uri: string; name: string; type: string }) => void;
  disabled?: boolean;
}

export default function ChatBtm({ onSendText, onSendImage, disabled }: Props) {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();

  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<React.ComponentRef<typeof ChatInput>>(null);

  const canSend = text.trim().length > 0 && !disabled;

  const send = () => {
    if (!canSend) return;
    onSendText(text.trim());
    setText('');
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const name = asset.fileName ?? `photo_${Date.now()}.jpg`;
      const type = asset.mimeType ?? 'image/jpeg';
      onSendImage({ uri: asset.uri, name, type });
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        t('common.camera_permission_title', { defaultValue: 'Permission needed' }),
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const name = asset.fileName ?? `photo_${Date.now()}.jpg`;
      const type = asset.mimeType ?? 'image/jpeg';
      onSendImage({ uri: asset.uri, name, type });
    }
  };

  const showAttachment = () => {
    Keyboard.dismiss();
    Alert.alert(
      t('chat.attach', { defaultValue: 'Send a photo' }),
      undefined,
      [
        { text: t('chat.take_photo', { defaultValue: 'Take photo' }), onPress: takePhoto },
        {
          text: t('chat.choose_from_gallery', { defaultValue: 'Choose from gallery' }),
          onPress: pickImage,
        },
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
      ],
    );
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: spacing.md,
        paddingTop: spacing.sm,
        paddingBottom:
          Platform.OS === 'ios'
            ? Math.max(insets.bottom, spacing.sm)
            : spacing.sm,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        gap: spacing.sm,
      }}
    >
      <TouchableOpacity
        onPress={showAttachment}
        disabled={disabled}
        activeOpacity={0.75}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Feather name="image" size={18} color={colors.textSecondary} />
      </TouchableOpacity>

      <View
        style={{
          flex: 1,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: focused ? colors.primary : colors.border,
          backgroundColor: colors.surfaceMuted,
          paddingHorizontal: spacing.md,
          paddingVertical: Platform.OS === 'ios' ? 10 : 6,
          maxHeight: 120,
        }}
      >
        <ChatInput
          ref={inputRef}
          value={text}
          onChangeText={setText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={t('chat.placeholder', { defaultValue: 'Type a message…' })}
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
}