// src/screens/chat/ChatRoom.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@theme';
import { Screen, AppBar } from '@ui';
import { useAppTranslation } from '../../i18n';
import { mockChat } from '../../domain/mocks';
import { postChat, postChatImage } from '../../state/actions/chat';
import type { RootState, AppDispatch } from '../../state/store';
import type { MainStackParamList } from '../../navigation/types';
import type { ChatMessage } from '../../domain/models/chat';

import ChatBtm from './ChatBtm';
import ChatScreenHead from './ChatScreenHead';
import MyChat from './MyChat';
import OthersChat from './OthersChat';
import ChatNotif from './ChatNotif';

type Nav = NativeStackNavigationProp<MainStackParamList, 'ChatRoom'>;

type LocalMessage = ChatMessage & {
  localStatus?: 'sending' | 'success' | 'failed';
};

export default function ChatRoomScreen() {
  const navigation = useNavigation<Nav>();
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;

  const user = useSelector((s: RootState) => s.user.user);
  const [messages, setMessages] = useState<LocalMessage[]>(mockChat);
  const listRef = useRef<FlatList<LocalMessage>>(null);

  // ── Scroll to bottom on mount and when keyboard shows ────────────
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 50);
  }, []);

  // ── Send text ────────────────────────────────────────────────────
  const sendText = useCallback(
    (text: string) => {
      const localId = `local_${Date.now()}`;
      const optimistic: LocalMessage = {
        id: localId,
        message: text,
        type: 'text',
        sender_id: user?.id ?? 0,
        sender: { id: user?.id ?? 0, name: user?.first_name },
        created_at: new Date().toISOString(),
        localStatus: 'sending',
      };
      setMessages((prev) => [...prev, optimistic]);

      dispatch(postChat({ message: text }))
        .then(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === localId ? { ...m, localStatus: 'success' } : m,
            ),
          );
        })
        .catch(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === localId ? { ...m, localStatus: 'failed' } : m,
            ),
          );
        });
    },
    [dispatch, user],
  );

  // ── Send image ───────────────────────────────────────────────────
  const sendImage = useCallback(
    (asset: { uri: string; name: string; type: string }) => {
      const localId = `local_${Date.now()}`;
      const optimistic: LocalMessage = {
        id: localId,
        message: asset.uri,
        type: 'image',
        sender_id: user?.id ?? 0,
        sender: { id: user?.id ?? 0, name: user?.first_name },
        created_at: new Date().toISOString(),
        localStatus: 'sending',
      };
      setMessages((prev) => [...prev, optimistic]);

      dispatch(postChatImage(asset))
        .then(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === localId ? { ...m, localStatus: 'success' } : m,
            ),
          );
        })
        .catch(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === localId ? { ...m, localStatus: 'failed' } : m,
            ),
          );
        });
    },
    [dispatch, user],
  );

  // ── Retry a failed send ──────────────────────────────────────────
  const retryMessage = useCallback(
    (msg: LocalMessage) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, localStatus: 'sending' } : m,
        ),
      );

      const action =
        msg.type === 'image'
          ? postChatImage({
              uri: msg.message,
              name: `photo_${Date.now()}.jpg`,
              type: 'image/jpeg',
            })
          : postChat({ message: msg.message });

      dispatch(action)
        .then(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msg.id ? { ...m, localStatus: 'success' } : m,
            ),
          );
        })
        .catch(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msg.id ? { ...m, localStatus: 'failed' } : m,
            ),
          );
        });
    },
    [dispatch],
  );

  return (
    <Screen padded={false} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, backgroundColor: colors.background }}>
        <AppBar
          title={t('chat.title', { defaultValue: 'Chat' })}
          onBack={() => navigation.goBack()}
        />
      </View>

      <ChatScreenHead />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 56 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m, i) => m.id ?? `${m.created_at}-${i}`}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: false })
          }
          renderItem={({ item, index }) => {
            const prev = messages[index - 1];
            const isMine = item.sender_id === user?.id;
            const showAvatar = !isMine && (!prev || prev.sender_id !== item.sender_id);
            const isFirstInGroup = !prev || prev.sender_id !== item.sender_id;

            // Notification style (rare — e.g. "walk-through started")
            if (item.type === 'text' && item.sender_id === 0) {
              return <ChatNotif text={item.message} />;
            }

            return isMine ? (
              <MyChat
                message={item}
                status={item.localStatus}
                onRetry={() => retryMessage(item)}
              />
            ) : (
              <OthersChat
                message={item}
                showAvatar={showAvatar}
                isFirstInGroup={isFirstInGroup}
              />
            );
          }}
        />

        <ChatBtm onSendText={sendText} onSendImage={sendImage} />
      </KeyboardAvoidingView>
    </Screen>
  );
}