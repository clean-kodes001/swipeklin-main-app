// Cleaner/components/chat/ChatBtm.tsx
import React, { useState } from 'react';
import {
  Alert,
  Keyboard,
  Platform,
  Pressable,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import ChatInput from './ChatInput';
import { useTheme } from '@theme';
import { postChat } from '../../store/actions/chats/postChat';
import { showToast } from '../../utils/showToast';

const MAX_IMAGE_BYTES = 9 * 1024 * 1024;

interface Props {
  pushMyChat: (
    message: string,
    time: Date,
    type?: 'text' | 'image',
  ) => void;
  startTyping?: (() => void) | null;
}

const ChatBtm: React.FC<Props> = ({ pushMyChat, startTyping = null }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const [message, setMessage] = useState('');
  const dispatch = useDispatch<any>();
  const insets = useSafeAreaInsets();
  const { pending } = useSelector((s: any) => s.chat);

  const sendAChat = (msg: string) => {
    if (msg.length > 0) {
      const data = { message: msg };
      setMessage('');
      const time = new Date();
      pushMyChat(msg, time);
      dispatch(postChat({ payload: data, cb: () => {} } as any));
    }
  };

  const sendImageAsset = (asset: ImagePicker.ImagePickerAsset) => {
    if (!asset?.uri) return;

    const size = asset.fileSize ?? 0;
    if (size && size > MAX_IMAGE_BYTES) {
      showToast({ type: 0, message: t('chat.photo_too_large') } as any);
      return;
    }

    // Normalize URI for FormData upload:
    //   - Android: keep as-is (content:// or file:// both work)
    //   - iOS: strip file:// prefix — the server rejects it
    const uri =
      Platform.OS === 'android' ? asset.uri : asset.uri.replace('file://', '');

    const filename =
      asset.fileName ||
      asset.uri.split('/').pop() ||
      `chat_${Date.now()}.jpg`;
    const match = /\.(\w+)$/.exec(filename);
    const type =
      asset.mimeType ||
      (match ? `image/${match[1]}` : 'image/jpeg');

    const image = { uri, name: filename, type };

    const time = new Date();
    // Local preview uses the on-device URI (still valid for display).
    pushMyChat(asset.uri, time, 'image');
    dispatch(postChat({ image } as any));
  };

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast({
        type: 0,
        message: t('common.camera_permission_required'),
      } as any);
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
        cameraType: ImagePicker.CameraType.back,
      });
      if (result.canceled || !result.assets?.[0]) return;
      sendImageAsset(result.assets[0]);
    } catch {
      showToast({ type: 0, message: t('chat.photo_failed') } as any);
    }
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast({
        type: 0,
        message: t('common.photo_library_permission_required', {
          defaultValue: 'Photo library permission is required.',
        }),
      } as any);
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
        selectionLimit: 1,
      });
      if (result.canceled || !result.assets?.[0]) return;
      sendImageAsset(result.assets[0]);
    } catch {
      showToast({ type: 0, message: t('chat.photo_failed') } as any);
    }
  };

  const handleAttachment = () => {
    Keyboard.dismiss();
    Alert.alert(t('chat.send_photo'), undefined, [
      { text: t('chat.take_photo'), onPress: pickFromCamera },
      { text: t('chat.choose_from_gallery'), onPress: pickFromGallery },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };

  return (
    <View
      style={{
        width: '100%',
        backgroundColor: colors.surfaceMuted,
        paddingHorizontal: spacing.md,
        paddingTop: spacing.sm,
        paddingBottom: Math.max(insets.bottom, 16),
        borderTopWidth: 1,
        borderTopColor: colors.divider,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <ChatInput
          handleEnterClicked={({ nativeEvent: { text } }: any) =>
            sendAChat(text)
          }
          attachmentPressed={handleAttachment}
          onChange={startTyping}
          onChangeText={setMessage}
          value={message}
        />
        <Pressable
          style={{ marginRight: 12 }}
          disabled={pending}
          onPress={() => {
            Keyboard.dismiss();
            sendAChat(message);
          }}
        >
          <Feather
            style={{ color: pending ? colors.textMuted : colors.primary }}
            size={32}
            name="arrow-up-circle"
          />
        </Pressable>
      </View>
    </View>
  );
};

export default ChatBtm;