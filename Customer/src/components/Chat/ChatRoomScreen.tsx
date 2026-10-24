// src/components/Chat/ChatRoomScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../theme';
import { useAppTranslation } from '../../i18n';
import { Screen, AppBar } from '../../ui';
import type { MainStackParamList } from '../../navigation/types';
import type { ChatMessage } from '../../domain/models/chat';

import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'ChatRoom'>;

const seed: ChatMessage[] = [
  {
    id: 'm1',
    text: 'Hi Ada! I am Marie, your cleaner for today.',
    senderId: 'cl_9',
    senderName: 'Marie',
    createdAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    status: 'sent',
  },
  {
    id: 'm2',
    text: 'Hi Marie! Looking forward to it 😊',
    senderId: 'me',
    senderName: 'Ada',
    createdAt: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
    status: 'sent',
  },
  {
    id: 'm3',
    text: 'I am on my way. Should arrive in about 12 minutes.',
    senderId: 'cl_9',
    senderName: 'Marie',
    createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
    status: 'sent',
  },
];

export default function ChatRoomScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors, spacing } = theme;
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<ChatMessage[]>(seed);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const send = (text: string) => {
    setMessages((m) => [
      ...m,
      {
        id: `local_${Date.now()}`,
        text,
        senderId: 'me',
        senderName: 'Ada',
        createdAt: new Date().toISOString(),
        status: 'sent',
      },
    ]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
  };

  // Scroll to bottom when keyboard opens
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => sub.remove();
  }, []);

  return (
    <Screen padded={false} edges={['top']}>
      {/* Header stays put — outside KeyboardAvoidingView */}
      <View style={{ paddingHorizontal: spacing.md, backgroundColor: colors.background }}>
        <AppBar title={t('chat.title')} onBack={() => navigation.goBack()} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 56 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.md,
            paddingTop: spacing.sm,
            paddingBottom: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: false })
          }
          renderItem={({ item, index }) => {
            const prev = messages[index - 1];
            const isMine = item.senderId === 'me';
            // Group consecutive messages from same sender
            const showAvatar =
              !isMine && (!prev || prev.senderId !== item.senderId);
            const isFirstInGroup =
              !prev || prev.senderId !== item.senderId;
            return (
              <MessageBubble
                message={item}
                isMine={isMine}
                showAvatar={showAvatar}
                isFirstInGroup={isFirstInGroup}
              />
            );
          }}
        />

        <ChatInput onSend={send} />
      </KeyboardAvoidingView>
    </Screen>
  );
}